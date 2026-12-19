import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const workforceGrants = {
  viewPlans: 'WorkforcePlans:View',
  createPlans: 'WorkforcePlans:Create',
  editPlans: 'WorkforcePlans:Edit',
  archivePlans: 'WorkforcePlans:Archive',
  restorePlans: 'WorkforcePlans:Restore',
  approvePlans: 'WorkforcePlans:Approve',
  viewBudgets: 'WorkforceBudgets:View',
  createBudgets: 'WorkforceBudgets:Create',
  editBudgets: 'WorkforceBudgets:Edit',
  submitBudgets: 'WorkforceBudgets:Submit',
  reviewBudgets: 'WorkforceBudgets:Review',
  viewEnvelopes: 'PositionEnvelopes:View',
  viewAmendments: 'EnvelopeAmendments:View',
  createAmendments: 'EnvelopeAmendments:Create',
  approveAmendments: 'EnvelopeAmendments:Approve',
  viewStaffing: 'StaffingRequests:View',
  createStaffing: 'StaffingRequests:Create',
  approveStaffing: 'StaffingRequests:Approve',
  viewTrace: 'WorkforcePlanning:ViewTrace',
  viewFinancials: 'WorkforcePlanning:ViewFinancials',
} as const;

export function isTenantActor(actor: Session | null): actor is Session {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin')
  );
}

export function hasWorkforceGrant(
  actor: Session | null,
  grant: (typeof workforceGrants)[keyof typeof workforceGrants],
): boolean {
  return isTenantActor(actor) && actor.permissions.includes(grant);
}

export const workforcePlansAllowed = (actor: Session | null): boolean =>
  hasWorkforceGrant(actor, workforceGrants.viewPlans);
export const workforceBudgetsAllowed = (actor: Session | null): boolean =>
  hasWorkforceGrant(actor, workforceGrants.viewBudgets);
export const positionEnvelopesAllowed = (actor: Session | null): boolean =>
  hasWorkforceGrant(actor, workforceGrants.viewEnvelopes);
export const envelopeAmendmentsAllowed = (actor: Session | null): boolean =>
  hasWorkforceGrant(actor, workforceGrants.viewAmendments);
export const staffingRequestsAllowed = (actor: Session | null): boolean =>
  hasWorkforceGrant(actor, workforceGrants.viewStaffing);
export const workforceTraceAllowed = (actor: Session | null): boolean =>
  hasWorkforceGrant(actor, workforceGrants.viewTrace);

export const workforceHubAllowed = (actor: Session | null): boolean =>
  workforcePlansAllowed(actor) ||
  workforceBudgetsAllowed(actor) ||
  positionEnvelopesAllowed(actor) ||
  envelopeAmendmentsAllowed(actor) ||
  staffingRequestsAllowed(actor) ||
  workforceTraceAllowed(actor);

const allowOrHome =
  (predicate: (actor: Session | null) => boolean): CanActivateFn =>
  () =>
    predicate(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

export const workforceHubGuard = allowOrHome(workforceHubAllowed);
export const workforcePlansGuard = allowOrHome(workforcePlansAllowed);
export const workforceBudgetsGuard = allowOrHome(workforceBudgetsAllowed);
export const positionEnvelopesGuard = allowOrHome(positionEnvelopesAllowed);
export const envelopeAmendmentsGuard = allowOrHome(envelopeAmendmentsAllowed);
export const staffingRequestsGuard = allowOrHome(staffingRequestsAllowed);
export const workforceTraceGuard = allowOrHome(workforceTraceAllowed);
