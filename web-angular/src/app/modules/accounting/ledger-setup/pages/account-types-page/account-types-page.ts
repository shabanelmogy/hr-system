import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  CardList,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCardTemplate,
  ConfirmationDialog,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  RowActions,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSource,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { accountTypesAllowed, accountingGrants, hasAccountingGrant } from '../../policy.public-api';
import { AccountTypeEditor } from '../../components/account-type-editor/account-type-editor';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import type {
  AccountNatureCode,
  AccountTypeDefinition,
  AccountTypeDefinitionMutation,
} from '../../types/ledger-setup';

@Component({
  selector: 'erp-account-types-page',
  imports: [
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    ConfirmationDialog,
    AccountTypeEditor,
    MyDataGrid,
    NgTemplateOutlet,
    OptionSelect,
    PageHeader,
    RowActions,
    UiTextPipe,
  ],
  templateUrl: './account-types-page.html',
  styleUrl: './account-types-page.scss',
})
export class AccountTypesPage {
  private readonly router = inject(Router);
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly toolbar = signal(false);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(10);
  readonly searchValue = signal('');
  readonly recordStatus = signal('active');

  readonly editorMode = signal<'add' | 'edit' | 'view' | null>(null);
  readonly confirmMode = signal<'archive' | 'restore' | null>(null);
  readonly selected = signal<AccountTypeDefinition | null>(null);
  readonly pending = signal(false);
  readonly error = signal('');

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor
        ? {
            actor,
            pageNumber: this.pageNumber(),
            pageSize: this.pageSize(),
            search: this.searchValue(),
            recordStatus: this.recordStatus(),
          }
        : null;
    }),
    ({ actor }) => accountTypesAllowed(actor),
    (q) =>
      this.service.accountTypes({
        pageNumber: q.pageNumber,
        pageSize: q.pageSize,
        search: q.search,
        recordStatus: q.recordStatus,
      }),
  );

  readonly canCreate = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.createAccountTypes),
  );
  readonly canEdit = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.editAccountTypes),
  );
  readonly canArchive = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.archiveAccountTypes),
  );
  readonly canRestore = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.restoreAccountTypes),
  );

  readonly views = computed(
    () =>
      [
        { id: 'grid' as const, icon: 'grid' as const, label: this.locale.translate('views.grid') },
        {
          id: 'cards' as const,
          icon: 'cards' as const,
          label: this.locale.translate('views.cards'),
        },
      ] as const,
  );
  readonly recordOptions = computed(() => [
    { value: 'active', label: this.text('recordStatus.active') },
    { value: 'archived', label: this.text('recordStatus.archived') },
    { value: 'all', label: this.text('recordStatus.all') },
  ]);

  readonly source = computed<CollectionSource<AccountTypeDefinition>>(() => {
    const query = {
      scopeKey: `account-types:${this.actor()?.companyId ?? ''}`,
      criteriaKey: JSON.stringify({ s: this.searchValue(), r: this.recordStatus() }),
      pageIndex: this.pageNumber() - 1,
      pageSize: this.pageSize(),
    };
    const state = this.read.state();
    return state.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: state.data.items,
            total: state.data.metaData.totalCount,
            hasNextPage: state.data.metaData.currentPage < state.data.metaData.totalPages,
          },
        }
      : { query, kind: state.kind };
  });

  readonly columns = computed<readonly CollectionColumn<AccountTypeDefinition>[]>(() => [
    { key: 'code', header: this.text('fields.code'), value: (row) => row.code },
    {
      key: 'name',
      header: this.locale.translate(
        this.locale.language().startsWith('ar') ? 'general.nameAr' : 'general.nameEn',
      ),
      value: (row) => (this.locale.language().startsWith('ar') ? row.nameAr : row.nameEn),
    },
    {
      key: 'natureCode',
      header: this.text('fields.natureCode'),
      value: (row) => this.natureLabel(row.natureCode),
    },
    {
      key: 'system',
      header: this.text('fields.system'),
      value: (row) => (row.isSystem ? this.text('system.yes') : this.text('system.no')),
    },
  ]);

  readonly id = (row: AccountTypeDefinition) => String(row.id);
  readonly label = (row: AccountTypeDefinition) => row.code;

  readonly actions = (row: AccountTypeDefinition): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (row.isDeleted) {
      if (this.canRestore()) {
        list.push({
          id: 'restore',
          label: this.locale.translate('actions.restore'),
          icon: 'restore',
          tone: 'success',
        });
      }
      return list;
    }
    if (this.canEdit()) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.canArchive() && !row.isSystem) {
      list.push({
        id: 'archive',
        label: this.locale.translate('actions.archive'),
        icon: 'archive',
        tone: 'danger',
      });
    }
    return list;
  };

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('accounting')]);
  }

  text(key: string): string {
    return this.locale.translate('accountTypes.' + key, 'accounting');
  }

  natureLabel(code: AccountNatureCode): string {
    return this.text(`nature.${code}`);
  }

  localizedName(nameAr: string, nameEn: string): string {
    return this.locale.language().startsWith('ar') ? nameAr : nameEn;
  }

  chooseView(next: string): void {
    if (next === 'grid' || next === 'cards') this.view.set(next);
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.searchValue.set(change.value.trim());
      this.pageNumber.set(1);
    }
  }

  openAdd(): void {
    this.selected.set(null);
    this.error.set('');
    this.editorMode.set('add');
  }

  act(row: AccountTypeDefinition, action: string): void {
    this.selected.set(row);
    this.error.set('');
    if (action === 'view' || action === 'edit') {
      this.editorMode.set(action);
    } else if (action === 'archive' || action === 'restore') {
      this.confirmMode.set(action);
    }
  }

  closeEditor(): void {
    this.editorMode.set(null);
    this.selected.set(null);
    this.error.set('');
  }

  async save(body: AccountTypeDefinitionMutation): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      const current = this.selected();
      if (this.editorMode() === 'edit' && current) {
        await firstValueFrom(
          this.service
            .updateAccountType(current.id, { ...body, rowVersion: current.rowVersion })
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('accountTypes.messages.updated', 'accounting', { code: body.code });
      } else {
        await firstValueFrom(
          this.service
            .createAccountType(body)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('accountTypes.messages.created', 'accounting', { code: body.code });
      }
      this.closeEditor();
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err, 'messages.updateError');
    } finally {
      this.pending.set(false);
    }
  }

  async confirm(): Promise<void> {
    const row = this.selected();
    const mode = this.confirmMode();
    if (!row || !mode) return;
    this.pending.set(true);
    try {
      if (mode === 'archive') {
        await firstValueFrom(
          this.service
            .archiveAccountType(row.id, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('accountTypes.messages.archived', 'accounting');
      } else {
        await firstValueFrom(
          this.service
            .restoreAccountType(row.id, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('accountTypes.messages.restored', 'accounting');
      }
      this.confirmMode.set(null);
      this.selected.set(null);
      this.read.refresh();
    } catch (err) {
      this.handleFailure(
        err,
        mode === 'archive' ? 'messages.archiveError' : 'messages.restoreError',
      );
    } finally {
      this.pending.set(false);
    }
  }

  private handleFailure(err: unknown, key: string): void {
    const status = err instanceof HttpErrorResponse ? err.status : 0;
    if (status === 409) {
      this.notices.failure('accountTypes.messages.conflictReloaded', 'accounting');
      this.confirmMode.set(null);
      this.closeEditor();
      this.read.refresh();
      return;
    }
    this.error.set(this.text(key));
    this.notices.failure('accountTypes.' + key, 'accounting');
  }

  back(): void {
    void this.router.navigateByUrl('/finance/ledger-setup');
  }
}
