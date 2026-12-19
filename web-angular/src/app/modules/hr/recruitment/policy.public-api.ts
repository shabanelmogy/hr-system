import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const recruitmentGrants = {
  view: 'Recruitment:View',
  createRequisitions: 'JobRequisitions:Create',
  submitRequisitions: 'JobRequisitions:Submit',
  reviewRequisitions: 'JobRequisitions:Review',
  cancelRequisitions: 'JobRequisitions:Cancel',
  createOpenings: 'JobOpenings:Create',
  openOpenings: 'JobOpenings:Open',
  pauseOpenings: 'JobOpenings:Pause',
  closeOpenings: 'JobOpenings:Close',
  createPostings: 'JobPostings:Create',
  editPostings: 'JobPostings:Edit',
  publishPostings: 'JobPostings:Publish',
  closePostings: 'JobPostings:Close',
  createCandidates: 'Candidates:Create',
  editCandidates: 'Candidates:Edit',
  createApplications: 'EmploymentApplications:Create',
  moveApplications: 'EmploymentApplications:Move',
  rejectApplications: 'EmploymentApplications:Reject',
  withdrawApplications: 'EmploymentApplications:Withdraw',
  hireCandidate: 'EmploymentApplications:Hire',
  scheduleInterviews: 'Interviews:Schedule',
  cancelInterviews: 'Interviews:Cancel',
  completeInterviews: 'Interviews:Complete',
  evaluateInterviews: 'Interviews:Evaluate',
  createOffers: 'JobOffers:Create',
  submitOffers: 'JobOffers:Submit',
  reviewOffers: 'JobOffers:Review',
  issueOffers: 'JobOffers:Issue',
  respondOffers: 'JobOffers:Respond',
  editSettings: 'RecruitmentSettings:Edit',
} as const;

export function hasRecruitmentGrant(
  actor: Session | null,
  grant: (typeof recruitmentGrants)[keyof typeof recruitmentGrants],
): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(grant)
  );
}

export const recruitmentAllowed = (actor: Session | null): boolean =>
  hasRecruitmentGrant(actor, recruitmentGrants.view);

export const recruitmentGuard: CanActivateFn = () =>
  recruitmentAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
