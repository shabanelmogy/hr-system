import { Component, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { formatByteSize } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  AppIcon,
  BooleanField,
  ContentTabs,
  DialogPanel,
  FeedbackState,
  FileField,
  FormCloseGuard,
  FormContainer,
  RecordSummary,
  StatusBadge,
  type ContentTab,
  type RecordSummaryField,
} from '../../../../../shared/ui/public-api';
import { TenantCrystalReportManagerState } from '../../state/tenant-crystal-report-manager-state';
import {
  canPublishCrystalVersion,
  canRevalidateCrystalVersion,
  tenantCrystalReportRights,
  type TenantCrystalReportDetail,
  type TenantCrystalReportRoleOption,
  type TenantCrystalReportValidationStatus,
  type TenantCrystalReportVersion,
} from '../../types/tenant-crystal-report';

@Component({
  selector: 'erp-tenant-crystal-report-detail-dialog',
  imports: [
    ActionButton,
    AppIcon,
    BooleanField,
    ContentTabs,
    DialogPanel,
    FeedbackState,
    FileField,
    FormCloseGuard,
    FormContainer,
    FormField,
    RecordSummary,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './tenant-crystal-report-detail-dialog.html',
  styleUrl: './tenant-crystal-report-detail-dialog.scss',
})
export class TenantCrystalReportDetailDialog {
  readonly state = inject(TenantCrystalReportManagerState);
  private readonly locale = inject(LocalizationRuntime);
  readonly closeGuard = viewChild.required(FormCloseGuard);
  readonly rights = tenantCrystalReportRights;

  readonly selectedTab = linkedSignal<string>(() => {
    this.state.detailId();
    return 'overview';
  });

  readonly tabs = computed<readonly ContentTab[]>(() => [
    { id: 'overview', label: this.text('overview') },
    { id: 'versions', label: this.text('versions') },
    { id: 'permissions', label: this.text('permissions') },
  ]);

  readonly revisionMessages = computed(() => ({
    fileRequired: this.text('validation.fileRequired'),
    invalidFile: this.text('fileHint'),
  }));

  readonly roleOptions = computed<readonly TenantCrystalReportRoleOption[]>(() => {
    const report = this.state.detail();
    if (!report) return [];
    if (this.state.capabilities().access) return this.state.roles();
    return report.access.map((grant) => ({ id: grant.roleId, name: grant.roleName }));
  });

  overviewFields(detail: TenantCrystalReportDetail): readonly RecordSummaryField[] {
    return [
      { id: 'entity', label: this.text('entity'), value: this.state.entityLabel(detail.entityKey) },
      { id: 'key', label: this.text('reportKey'), value: detail.reportKey, direction: 'ltr' },
      {
        id: 'version',
        label: this.text('version'),
        value: detail.currentVersionNumber === null ? '—' : 'v' + detail.currentVersionNumber,
      },
      {
        id: 'status',
        label: this.text('status'),
        value: this.text(
          detail.isArchived ? 'archived' : detail.isPublished ? 'published' : 'draft',
        ),
      },
      {
        id: 'updated',
        label: this.text('updatedOn'),
        value: this.state.formatDateTime(detail.updatedOn),
      },
    ];
  }

  sourceIdentity(version: TenantCrystalReportVersion): string {
    return this.locale.translate('crystalReports.sourceIdentity', 'reporting', {
      fileName: version.originalFileName,
      size: formatByteSize(version.size, this.locale.language()),
    });
  }

  sourceHash(version: TenantCrystalReportVersion): string {
    return this.locale.translate('crystalReports.sourceHash', 'reporting', {
      hash: version.sha256,
    });
  }

  validationEvidence(version: TenantCrystalReportVersion): string {
    return this.locale.translate('crystalReports.validationEvidence', 'reporting', {
      schemaVersion: version.validationContractSchemaVersion ?? '',
      fingerprint: version.validationContractFingerprint ?? '—',
    });
  }

  validationAccent(status: TenantCrystalReportValidationStatus): string {
    if (status === 'Valid') return 'var(--success)';
    if (status === 'Invalid') return 'var(--destructive)';
    return 'var(--warning)';
  }

  canRevalidate(detail: TenantCrystalReportDetail): boolean {
    return canRevalidateCrystalVersion(this.state.capabilities().upload, detail.isArchived);
  }

  canPublish(detail: TenantCrystalReportDetail, version: TenantCrystalReportVersion): boolean {
    return canPublishCrystalVersion(
      version.validationStatus,
      this.state.capabilities().publish,
      detail.isArchived,
    );
  }

  private text(key: string): string {
    return this.locale.translate('crystalReports.' + key, 'reporting');
  }
}
