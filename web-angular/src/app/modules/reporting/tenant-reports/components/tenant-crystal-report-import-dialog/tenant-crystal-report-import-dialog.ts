import { Component, computed, inject } from '@angular/core';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { formatByteSize } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  AppIcon,
  DialogPanel,
  FeedbackState,
  OptionSelect,
  RecordSummary,
  StatusBadge,
  TextField,
} from '../../../../../shared/ui/public-api';
import { TenantCrystalReportManagerState } from '../../state/tenant-crystal-report-manager-state';
import type { DiscoveredCrystalReport } from '../../types/tenant-crystal-report';

@Component({
  selector: 'erp-tenant-crystal-report-import-dialog',
  imports: [
    ActionButton,
    AppIcon,
    DialogPanel,
    FeedbackState,
    OptionSelect,
    RecordSummary,
    StatusBadge,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './tenant-crystal-report-import-dialog.html',
  styleUrl: './tenant-crystal-report-import-dialog.scss',
})
export class TenantCrystalReportImportDialog {
  readonly state = inject(TenantCrystalReportManagerState);
  private readonly locale = inject(LocalizationRuntime);

  readonly entityOptions = computed(() => [
    { value: '', label: this.locale.translate('globalTemplates.allEntities', 'reporting') },
    ...this.state.entities().map((entity) => ({
      value: entity.entityKey,
      label: this.state.entityLabel(entity.entityKey),
    })),
  ]);

  readonly visibleCandidates = computed(() => {
    const term = this.state.candidateSearch().trim().toLocaleLowerCase();
    return this.state.candidates().filter((item) => {
      if (!term) return true;
      return [item.displayName, item.subject, item.entityKey, item.fileName].some((value) =>
        value?.toLocaleLowerCase().includes(term),
      );
    });
  });

  candidateMetadata(item: DiscoveredCrystalReport): string {
    return [
      this.state.entityLabel(item.entityKey),
      item.fileName,
      formatByteSize(item.size, this.locale.language()),
    ].join(' · ');
  }
}
