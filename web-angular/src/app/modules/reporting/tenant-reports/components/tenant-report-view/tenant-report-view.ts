import { Component, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  FeedbackState,
  OptionSelect,
  PdfViewer,
  ReportWorkspace,
  TextField,
} from '../../../../../shared/ui/public-api';
import { tenantReportAllowed } from '../../policy.public-api';
import { TenantReportService } from '../../services/tenant-report-service';

@Component({
  selector: 'erp-tenant-report-view',
  imports: [
    ActionButton,
    FeedbackState,
    OptionSelect,
    PdfViewer,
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
  private readonly selected = computed(() =>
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
  readonly draft = linkedSignal<Readonly<Record<string, string>>>(() => {
    this.scope();
    return {};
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

  change(key: string, value: string): void {
    this.draft.update((draft) => ({ ...draft, [key]: value.slice(0, 100) }));
  }

  render(): void {
    const filters = Object.fromEntries(
      this.filters().flatMap(({ key }) => {
        const value = this.draft()[key]?.trim();
        return value ? [[key, value]] : [];
      }),
    );
    if (JSON.stringify(this.applied()) === JSON.stringify(filters)) this.document.refresh();
    else this.applied.set(filters);
  }

  reset(): void {
    this.draft.set({});
    this.render();
  }
}
