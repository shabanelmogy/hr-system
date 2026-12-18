import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { CommandFailure, UnsavedChanges } from '../../../../../shared/data/public-api';
import {
  SpreadsheetFiles,
  SpreadsheetError,
  type SpreadsheetPolicy,
  type ImportRowStatus,
} from '../../../../../shared/data/spreadsheet-public-api';
import { AddressTypeService } from '../services/address-type-service';
import {
  addressTypeFields,
  addressTypeNameError,
  type AddressTypeDraft,
} from '../types/address-type';
import { AddressTypeWorkspace } from './address-type-workspace';

type ImportRow = {
  number: number;
  draft: AddressTypeDraft;
  status: ImportRowStatus;
  issue: string;
};

@Injectable()
export class AddressTypeImportState {
  private readonly workspace = inject(AddressTypeWorkspace);
  private readonly service = inject(AddressTypeService);
  private readonly files = inject(SpreadsheetFiles);
  private readonly drafts = inject(UnsavedChanges);
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly destroy = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private generation = 0;
  readonly policy: SpreadsheetPolicy = {
    headers: addressTypeFields,
    maxRows: 100,
    maxBytes: 5 * 1048576,
  };
  readonly rows = signal<readonly ImportRow[]>([]);
  readonly file = signal('');
  readonly busy = signal(false);
  readonly locked = signal(false);
  readonly message = signal('');
  readonly details = signal<Readonly<Record<string, string | number>>>({});
  readonly canSubmit = computed(
    () => !this.locked() && this.rows().some((row) => row.status === 'pending'),
  );
  readonly failed = computed(
    () =>
      this.locked() ||
      this.rows().some((row) => row.status === 'failed' || row.status === 'invalid'),
  );

  constructor() {
    const unregister = this.drafts.register({
      read: () => ({
        identity: 'address-types-import',
        revision: this.generation,
        active: this.workspace.canWrite('create'),
        unsaved: this.canSubmit(),
        pending: this.busy(),
      }),
      invalidate: () => this.reset(),
    });
    effect(() => {
      this.actor();
      untracked(() => this.reset());
    });
    this.destroy.onDestroy(() => {
      unregister();
      this.lifetime.abort();
    });
  }

  async select(file: File): Promise<void> {
    if (!this.workspace.canWrite('create') || this.busy() || this.locked()) return;
    const owner = this.actor();
    if (!(await this.clear()) || this.actor() !== owner || !this.workspace.canWrite('create'))
      return;
    this.file.set(file.name);
    this.busy.set(true);
    const generation = this.generation;
    try {
      const raw = await this.files.parse(file, this.policy);
      if (!this.current(generation)) return;
      const used = { nameAr: new Set<string>(), nameEn: new Set<string>() };
      this.rows.set(
        raw.map(({ rowNumber, values }) => {
          const draft = { nameAr: values[0]?.trim() ?? '', nameEn: values[1]?.trim() ?? '' };
          for (const field of addressTypeFields) {
            const error = addressTypeNameError(draft[field]);
            if (error)
              return { number: rowNumber, draft, status: 'invalid', issue: 'validation.' + error };
          }
          if (
            addressTypeFields.some((field) =>
              used[field].has(draft[field].toLocaleLowerCase('en-US')),
            )
          )
            return {
              number: rowNumber,
              draft,
              status: 'invalid',
              issue: 'addressTypes.import.duplicateInFile',
            };
          for (const field of addressTypeFields)
            used[field].add(draft[field].toLocaleLowerCase('en-US'));
          return { number: rowNumber, draft, status: 'pending', issue: '' };
        }),
      );
    } catch (error: unknown) {
      if (!this.current(generation)) return;
      const failure =
        error instanceof SpreadsheetError ? error : new SpreadsheetError('parseFailed');
      this.message.set('imports.errors.' + failure.code);
      this.details.set(failure.details);
    } finally {
      if (this.current(generation)) this.busy.set(false);
    }
  }

  async clear(): Promise<boolean> {
    if (this.busy() || this.locked()) return false;
    const stamp = this.drafts.stamp();
    if (!(await this.drafts.request('address-types:replace-import')) || !this.drafts.matches(stamp))
      return false;
    this.reset();
    return true;
  }

  async submit(): Promise<void> {
    if (!this.workspace.canWrite('create') || this.busy() || !this.canSubmit()) return;
    const generation = this.generation;
    const drafts = this.rows()
      .filter((row) => row.status === 'pending')
      .map((row) => row.draft);
    this.busy.set(true);
    try {
      await firstValueFrom(
        this.service.bulkCreate(drafts).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (!this.current(generation)) return;
      this.finish('uploaded', 'addressTypes.import.importSuccess');
      this.details.set({ count: drafts.length });
      this.workspace.read.refreshInBackground();
    } catch (error: unknown) {
      if (!this.current(generation)) return;
      if (error instanceof CommandFailure && (error.status === 401 || error.status === 403)) {
        this.reset();
        this.message.set('authorization.forbidden.title');
        return;
      }
      const uncertain = !(error instanceof CommandFailure) || error.outcome === 'uncertain';
      this.locked.set(uncertain);
      this.finish(
        uncertain ? 'uncertain' : 'failed',
        uncertain ? 'imports.submissionUncertain' : 'imports.batchRejected',
      );
      if (uncertain) this.workspace.read.refreshInBackground();
    } finally {
      if (this.current(generation)) this.busy.set(false);
    }
  }

  async template(): Promise<Blob | null> {
    const generation = this.generation;
    if (!this.current(generation)) return null;
    try {
      const blob = await this.files.template(this.policy.headers);
      return this.current(generation) ? blob : null;
    } catch {
      if (this.current(generation)) this.message.set('imports.errors.templateFailed');
      return null;
    }
  }

  private current(generation: number): boolean {
    return (
      !this.destroy.destroyed && this.generation === generation && this.workspace.canWrite('create')
    );
  }

  private finish(status: ImportRowStatus, key: string): void {
    this.rows.update((rows) =>
      rows.map((row) => (row.status === 'pending' ? { ...row, status } : row)),
    );
    this.message.set(key);
  }

  private reset(): void {
    this.generation++;
    this.rows.set([]);
    this.file.set('');
    this.message.set('');
    this.details.set({});
    this.busy.set(false);
    this.locked.set(false);
  }
}
