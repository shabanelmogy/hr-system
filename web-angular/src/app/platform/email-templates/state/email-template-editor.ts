import {
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { form, submit, type FieldTree } from '@angular/forms/signals';
import { firstValueFrom, Subject, takeUntil } from 'rxjs';
import { CommandFailure, UnsavedChanges } from '../../../shared/data/public-api';
import { mapServerFieldErrors, type CloseConsent } from '../../../shared/ui/public-api';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { EmailTemplateService } from '../services/email-template-service';
import {
  emailTemplateAllowed,
  type EmailDraft,
  type EmailPreview,
  type EmailTemplate,
} from '../types/email-template';
import { validateEmailDraft } from '../validation/email-draft';
import { EmailTemplateList } from './email-template-list';

type Intent = 'view' | 'edit' | 'reset';
interface Target {
  actor: Session;
  row: EmailTemplate;
  intent: Intent;
  id: string;
}
type Feedback = 'error' | 'conflict' | 'uncertain' | 'forbidden' | '';

@Injectable()
export class EmailTemplateEditor {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly list = inject(EmailTemplateList);
  private readonly api = inject(EmailTemplateService);
  private readonly drafts = inject(UnsavedChanges);
  private readonly cancelled = new Subject<void>();
  private readonly current = signal<Target | null>(null);
  private readonly operation = signal<'preview' | 'reset' | null>(null);
  private sequence = 0;
  readonly active = computed(() => {
    const target = this.current();
    return target?.actor === this.actor() ? target : null;
  });
  readonly identity = computed(() => this.active()?.id ?? '');
  readonly feedback = signal<Feedback>('');
  readonly snapshot = signal<{ draft: EmailDraft; preview: EmailPreview } | null>(null);
  readonly form: FieldTree<EmailDraft> = form(
    signal<EmailDraft>({ subject: '', body: '' }),
    validateEmailDraft,
    {
      submission: { action: () => this.save(), ignoreValidators: 'none' },
    },
  );
  readonly revision = linkedSignal<EmailDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly pending = computed(() => this.form().submitting() || this.operation() !== null);
  readonly previewing = computed(() => this.operation() === 'preview');
  readonly unsaved = computed(() => this.active()?.intent === 'edit' && this.form().dirty());
  readonly reloadRequired = computed(() => ['conflict', 'uncertain'].includes(this.feedback()));
  readonly editable = computed(
    () =>
      this.active()?.intent === 'edit' &&
      this.allowed('edit') &&
      this.feedback() !== 'forbidden' &&
      !this.reloadRequired(),
  );

  constructor() {
    const unregister = this.drafts.register({
      read: () => ({
        active: this.active() !== null,
        identity: this.identity(),
        revision: this.revision(),
        unsaved: this.unsaved(),
        pending: this.pending(),
      }),
      invalidate: () => this.clear(),
    });
    effect(() => {
      if (this.current() && !this.active()) untracked(() => this.clear());
    });
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.clear();
      this.cancelled.complete();
    });
  }

  allowed(intent: Intent): boolean {
    return emailTemplateAllowed(
      this.actor(),
      intent === 'view' ? 'View' : intent === 'edit' ? 'Edit' : 'Reset',
    );
  }

  open(row: EmailTemplate, intent: string): void {
    const actor = this.actor();
    if (
      !actor ||
      this.active() ||
      this.pending() ||
      this.list.read.pending() ||
      this.drafts.busy() ||
      (intent !== 'view' && intent !== 'edit' && intent !== 'reset') ||
      !this.allowed(intent) ||
      (intent === 'reset' && !row.isCustomized) ||
      !this.list.rows().includes(row)
    )
      return;
    this.clear();
    this.form().reset({ subject: row.subject, body: row.body });
    this.current.set({ actor, row, intent, id: 'email-template:' + ++this.sequence });
  }

  close(consent?: CloseConsent): void {
    if (
      this.pending() ||
      (this.active()?.intent !== 'reset' &&
        (consent?.identity !== this.identity() || consent.revision !== this.revision()))
    )
      return;
    if (this.reloadRequired()) this.list.read.refreshInBackground();
    this.clear();
  }

  async resetTemplate(): Promise<void> {
    const target = this.active();
    if (
      target?.intent !== 'reset' ||
      this.pending() ||
      !this.allowed('reset') ||
      this.reloadRequired() ||
      this.feedback() === 'forbidden'
    )
      return;
    this.feedback.set('');
    this.operation.set('reset');
    try {
      await firstValueFrom(this.api.reset(target.row).pipe(takeUntil(this.cancelled)));
      if (this.active() === target) this.saved();
    } catch (error: unknown) {
      if (this.active() === target) this.fail(error, true);
    } finally {
      if (this.active() === target) this.operation.set(null);
    }
  }

  async preview(): Promise<void> {
    const target = this.active();
    if (!target || target.intent === 'reset' || this.pending() || !this.allowed('view')) return;
    if (target.intent === 'edit' && !this.editable()) return;
    this.feedback.set('');
    if (target.intent === 'view') {
      await this.render(target);
      return;
    }
    await submit(this.form, async () => this.render(target, this.form().value()));
  }

  private async render(target: Target, draft?: EmailDraft) {
    this.operation.set('preview');
    try {
      const preview = await firstValueFrom(
        this.api.preview(target.row, draft && this.payload(draft)).pipe(takeUntil(this.cancelled)),
      );
      if (this.active() === target)
        this.snapshot.set({ preview, draft: draft ?? this.form().value() });
    } catch (error: unknown) {
      if (this.active() === target) {
        const failure = this.fail(error, false);
        if (draft) return this.fieldErrors(failure, draft);
      }
    } finally {
      if (this.active() === target) this.operation.set(null);
    }
    return undefined;
  }

  private async save() {
    const target = this.active();
    if (!target || !this.editable() || this.operation()) return;
    this.feedback.set('');
    const draft = this.form().value();
    try {
      await firstValueFrom(
        this.api.save(target.row, this.payload(draft)).pipe(takeUntil(this.cancelled)),
      );
      if (this.active() === target) this.saved();
    } catch (error: unknown) {
      if (this.active() === target) return this.fieldErrors(this.fail(error, true), draft);
    }
    return undefined;
  }

  private fieldErrors(failure: CommandFailure, draft: EmailDraft) {
    const subject = failure.fieldErrors['subject'] ?? failure.fieldErrors['request.subject'];
    const body = failure.fieldErrors['body'] ?? failure.fieldErrors['request.body'];
    return mapServerFieldErrors(
      this.form,
      {
        ...(subject ? { subject } : {}),
        ...(body ? { body } : {}),
      },
      draft,
    );
  }

  private payload(draft: EmailDraft): EmailDraft {
    return { ...draft, subject: draft.subject.trim() };
  }

  private fail(error: unknown, write: boolean): CommandFailure {
    const failure = error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
    this.feedback.set(
      failure.status === 403 || failure.status === 401
        ? 'forbidden'
        : write && failure.status === 409
          ? 'conflict'
          : write && failure.outcome === 'uncertain'
            ? 'uncertain'
            : 'error',
    );
    return failure;
  }

  private saved(): void {
    this.clear();
    this.list.read.refreshInBackground();
  }

  private clear(): void {
    this.cancelled.next();
    this.current.set(null);
    this.operation.set(null);
    this.snapshot.set(null);
    this.feedback.set('');
  }
}
