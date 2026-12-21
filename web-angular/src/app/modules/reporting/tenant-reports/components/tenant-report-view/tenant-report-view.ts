import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { applyEach, form, FormField, MAX_LENGTH, metadata } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  AppIcon,
  DialogPanel,
  FeedbackState,
  FileField,
  FormContainer,
  ReportCriteria,
  PdfViewer,
  ReportWorkspace,
  TextField,
  type ReferenceId,
  type ReferenceSource,
} from '../../../../../shared/ui/public-api';
import { tenantReportAllowed } from '../../policy.public-api';
import { TenantReportService } from '../../services/tenant-report-service';

@Component({
  selector: 'erp-tenant-report-view',
  imports: [
    ActionButton,
    AppIcon,
    DialogPanel,
    FormField,
    FeedbackState,
    FileField,
    FormContainer,
    ReportCriteria,
    PdfViewer,
    NgTemplateOutlet,
    ReportWorkspace,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './tenant-report-view.html',
  styleUrl: './tenant-report-view.scss',
})
export class TenantReportView {
  readonly entity = input.required<string>();
  readonly filters = input.required<readonly { key: string; label: string }[]>();
  /** The host page owns the PageHeader and receives the PDF action template. */
  readonly externalActions = input(false);
  readonly showFilterBar = input(true);
  readonly catalogError = input.required<string>();
  readonly unavailable = input.required<string>();
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly locale = inject(LocalizationRuntime);
  private readonly service = inject(TenantReportService);
  private readonly viewer = viewChild(PdfViewer);
  readonly headerActions = computed(() => this.viewer()?.actionsTemplate() ?? null);
  private readonly scope = computed(() => {
    const actor = this.actor();
    return actor ? { actor, entity: this.entity() } : null;
  });
  readonly catalog = createScopedRead(
    this.scope,
    ({ actor }) => tenantReportAllowed(actor),
    ({ entity }) => this.service.catalog(entity),
  );
  private readonly reports = computed(() => {
    const state = this.catalog.state();
    return state.kind === 'ready' ? state.data : [];
  });
  readonly selectedId = linkedSignal(() => this.reports()[0]?.id ?? '');
  readonly criteriaVisible = computed(() => this.showFilterBar() && this.options().length > 0);
  readonly selected = computed(() =>
    this.reports().find((report) => report.id === this.selectedId()),
  );
  readonly options = computed(() =>
    this.reports().map((report) => ({
      value: report.id,
      label:
        (this.locale.language() === 'ar' ? report.summaryTitle : report.summarySubject) ||
        report.displayName,
    })),
  );
  readonly source = computed<ReferenceSource>(() => {
    const actor = this.actor();
    const query = {
      scopeKey: JSON.stringify([actor?.userId, actor?.tenantId, actor?.companyId, this.entity()]),
      search: '',
    };
    const catalog = this.catalog.state();
    if (catalog.kind !== 'ready') return { query, kind: catalog.kind };
    return { query, kind: 'ready', result: { query, options: this.options(), hasMore: false } };
  });
  private readonly keys = computed(() => this.filters().map(({ key }) => key), {
    equal: (previous, current) =>
      previous.length === current.length && previous.every((key, index) => key === current[index]),
  });
  private readonly emptyDraft = computed<Record<string, string>>(() => {
    this.scope();
    return Object.fromEntries(this.keys().map((key) => [key, '']));
  });
  private readonly draft = linkedSignal(() => this.emptyDraft());
  readonly criteria = form(
    this.draft,
    (path) => applyEach(path, (item) => metadata(item, MAX_LENGTH, () => 100)),
    { submission: { action: () => Promise.resolve(this.render()) } },
  );
  readonly uploadOpen = signal(false);
  readonly sourcePending = signal(false);
  readonly sourceFailure = signal(false);
  readonly uploadForm = form(signal<{ file: File | null }>({ file: null }), {
    submission: { action: () => this.uploadVersion() },
  });
  private readonly applied = linkedSignal<Readonly<Record<string, string>>>(() => {
    this.scope();
    this.selectedId();
    return {};
  });
  private readonly spec = computed(() => {
    const scope = this.scope();
    const report = this.selected();
    return scope && report
      ? { actor: scope.actor, report, language: this.locale.language(), filters: this.applied() }
      : null;
  });
  readonly document = createScopedRead(
    this.spec,
    ({ actor }) => tenantReportAllowed(actor),
    ({ report, language, filters }) => this.service.render(report, language, filters),
  );
  readonly tab = signal('criteria');

  constructor() {
    void this.locale.loadNamespace('reporting');
  }

  selectReport(id: ReferenceId | null): void {
    if (typeof id === 'string' && this.reports().some((report) => report.id === id)) {
      this.selectedId.set(id);
    }
  }

  render(): void {
    const filters = Object.fromEntries(
      this.filters().flatMap(({ key }) => {
        const value = this.draft()[key]?.slice(0, 100).trim();
        return value ? [[key, value]] : [];
      }),
    );
    if (JSON.stringify(this.applied()) === JSON.stringify(filters)) this.document.refresh();
    else this.applied.set(filters);
  }

  reset(): void {
    this.criteria().reset(this.emptyDraft());
    this.render();
  }

  async downloadSource(): Promise<void> {
    const report = this.selected();
    if (!report?.canDownloadSource || this.sourcePending()) return;
    this.sourcePending.set(true);
    this.sourceFailure.set(false);
    try {
      await firstValueFrom(this.service.downloadSource(report));
    } catch {
      this.sourceFailure.set(true);
    } finally {
      this.sourcePending.set(false);
    }
  }

  async uploadVersion(): Promise<void> {
    const report = this.selected();
    const file = this.uploadForm().value().file;
    if (!report?.canUploadVersion || !file || this.sourcePending()) return;
    this.sourcePending.set(true);
    this.sourceFailure.set(false);
    try {
      await firstValueFrom(this.service.uploadVersion(report, file));
      this.uploadOpen.set(false);
      this.uploadForm().reset({ file: null });
      this.catalog.refresh();
    } catch {
      this.sourceFailure.set(true);
    } finally {
      this.sourcePending.set(false);
    }
  }

  closeUpload(): void {
    if (this.sourcePending()) return;
    this.uploadOpen.set(false);
    this.uploadForm().reset({ file: null });
  }
}
