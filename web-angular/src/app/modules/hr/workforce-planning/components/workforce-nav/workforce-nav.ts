import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ActionButton, ActionButtonGroup } from '../../../../../shared/ui/public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime } from '../../../../../platform/localization/public-api';
import {
  envelopeAmendmentsAllowed,
  positionEnvelopesAllowed,
  staffingRequestsAllowed,
  workforceBudgetsAllowed,
  workforcePlansAllowed,
  workforceTraceAllowed,
} from '../../policy.public-api';

type TabId =
  | 'hub'
  | 'plans'
  | 'budgets'
  | 'position-envelopes'
  | 'envelope-amendments'
  | 'staffing-requests'
  | 'trace';

@Component({
  selector: 'erp-workforce-nav',
  imports: [ActionButton, ActionButtonGroup],
  templateUrl: './workforce-nav.html',
  styleUrl: './workforce-nav.scss',
})
export class WorkforceNav {
  readonly active = input.required<TabId>();
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);

  readonly label = computed(() =>
    this.locale.translate('workforcePlanning.overview.title', 'hr-workforce'),
  );

  readonly tabs = computed(() => {
    const actor = this.auth.readIdentity();
    const list: { id: TabId; label: string; href: string }[] = [
      { id: 'hub', label: this.label(), href: '/workforce-planning' },
    ];
    if (workforcePlansAllowed(actor)) {
      list.push({
        id: 'plans',
        label: this.locale.translate('workforcePlanning.title', 'hr-workforce'),
        href: '/workforce-planning/plans',
      });
    }
    if (workforceBudgetsAllowed(actor)) {
      list.push({
        id: 'budgets',
        label: this.locale.translate('workforceBudget.title', 'hr-workforce'),
        href: '/workforce-planning/budgets',
      });
    }
    if (positionEnvelopesAllowed(actor)) {
      list.push({
        id: 'position-envelopes',
        label: this.locale.translate('envelopes.title', 'hr-workforce'),
        href: '/workforce-planning/position-envelopes',
      });
    }
    if (staffingRequestsAllowed(actor)) {
      list.push({
        id: 'staffing-requests',
        label: this.locale.translate('staffing.requests.title', 'hr-workforce'),
        href: '/workforce-planning/staffing-requests',
      });
    }
    if (envelopeAmendmentsAllowed(actor)) {
      list.push({
        id: 'envelope-amendments',
        label: this.locale.translate('staffing.amendments.title', 'hr-workforce'),
        href: '/workforce-planning/envelope-amendments',
      });
    }
    if (workforceTraceAllowed(actor)) {
      list.push({
        id: 'trace',
        label: this.locale.translate('workforceTrace.title', 'hr-workforce'),
        href: '/workforce-planning/trace',
      });
    }
    return list;
  });

  open(href: string): void {
    void this.router.navigateByUrl(href);
  }
}
