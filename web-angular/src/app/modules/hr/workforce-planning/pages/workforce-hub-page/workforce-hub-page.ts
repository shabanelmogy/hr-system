import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { contrastRatio } from '@app/tokens';
import {
  LauncherGrid,
  PageHeader,
  type AppIconName,
  type LauncherItem,
} from '../../../../../shared/ui/public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { ThemeService } from '../../../../../../theme/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  envelopeAmendmentsAllowed,
  positionEnvelopesAllowed,
  staffingRequestsAllowed,
  workforceBudgetsAllowed,
  workforcePlansAllowed,
  workforceTraceAllowed,
} from '../../policy.public-api';
import { WorkforceNav } from '../../components/workforce-nav/workforce-nav';

interface HubEntry {
  id: string;
  labelKey: string;
  href: string;
  icon: AppIconName;
  eyebrowKey: string;
  allowed: boolean;
}

@Component({
  selector: 'erp-workforce-hub-page',
  imports: [LauncherGrid, PageHeader, UiTextPipe, WorkforceNav],
  templateUrl: './workforce-hub-page.html',
  styleUrl: './workforce-hub-page.scss',
})
export class WorkforcePlanningHubPage {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly theme = inject(ThemeService);

  readonly items = computed<readonly LauncherItem[]>(() => {
    const actor = this.auth.readIdentity();
    const accent = this.theme.theme().modules.hr;
    const contrast =
      contrastRatio(accent, '#FFFFFF') >= contrastRatio(accent, '#000000') ? '#FFFFFF' : '#000000';
    const entries: HubEntry[] = [
      {
        id: 'plans',
        labelKey: 'workforcePlanning.title',
        href: '/workforce-planning/plans',
        icon: 'dataset',
        eyebrowKey: 'workforcePlanning.navigation.planningApproval',
        allowed: workforcePlansAllowed(actor),
      },
      {
        id: 'budgets',
        labelKey: 'workforceBudget.title',
        href: '/workforce-planning/budgets',
        icon: 'assessment',
        eyebrowKey: 'workforcePlanning.navigation.planningApproval',
        allowed: workforceBudgetsAllowed(actor),
      },
      {
        id: 'position-envelopes',
        labelKey: 'envelopes.title',
        href: '/workforce-planning/position-envelopes',
        icon: 'badge',
        eyebrowKey: 'workforcePlanning.navigation.capacityDemand',
        allowed: positionEnvelopesAllowed(actor),
      },
      {
        id: 'staffing-requests',
        labelKey: 'staffing.requests.title',
        href: '/workforce-planning/staffing-requests',
        icon: 'team',
        eyebrowKey: 'workforcePlanning.navigation.capacityDemand',
        allowed: staffingRequestsAllowed(actor),
      },
      {
        id: 'envelope-amendments',
        labelKey: 'staffing.amendments.title',
        href: '/workforce-planning/envelope-amendments',
        icon: 'edit',
        eyebrowKey: 'workforcePlanning.navigation.capacityDemand',
        allowed: envelopeAmendmentsAllowed(actor),
      },
      {
        id: 'trace',
        labelKey: 'workforceTrace.title',
        href: '/workforce-planning/trace',
        icon: 'assessment',
        eyebrowKey: 'workforcePlanning.navigation.monitoringAnalysis',
        allowed: workforceTraceAllowed(actor),
      },
    ];
    return entries
      .filter((entry) => entry.allowed)
      .map((entry) => ({
        id: entry.id,
        label: this.locale.translate(entry.labelKey, 'hr-workforce'),
        href: entry.href,
        icon: entry.icon,
        accent,
        contrast,
        eyebrow: this.locale.translate(entry.eyebrowKey, 'hr-workforce'),
      }));
  });

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-workforce'),
    ]);
  }

  back(): void {
    void this.router.navigateByUrl('/apps/hr');
  }
}
