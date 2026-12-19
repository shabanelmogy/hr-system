import { TestBed } from '@angular/core/testing';
import { of, throwError, type Observable } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { CommandFailure } from '../../../shared/data/public-api';
import { AuthSession } from '../../auth/session.public-api';
import { UserService } from '../services/user-service';
import type { UserRecord } from '../types/user';
import { UserBranchAccessState } from './user-branch-access-state';

const sampleUser: UserRecord = {
  id: 'u-1',
  firstName: 'Ali',
  lastName: 'Hassan',
  userName: 'ali',
  email: 'ali@example.test',
  isDisabled: false,
  isLocked: false,
  roles: ['Branch Admin'],
  companyIds: [1],
  defaultCompanyId: 1,
  lifecycleStatus: 'active',
  archivedOn: null,
  archiveReason: null,
};

describe('UserBranchAccessState', () => {
  function setup(overrides?: { replace$?: Observable<void> }) {
    const service = {
      branchAccess: vi.fn(() =>
        of({
          userId: 'u-1',
          userName: 'ali',
          companyId: 1,
          companyName: 'Test Co',
          mode: 'AllBranches' as const,
          selectedBranchIds: [] as number[],
          revision: 1,
          availableBranches: [
            { branchId: 10, code: 'CAI', nameEn: 'Cairo', nameAr: 'القاهرة', isActive: true },
          ],
        }),
      ),
      replaceBranchAccess: vi.fn(() => overrides?.replace$ ?? of(undefined)),
    };
    const auth = {
      readIdentity: () => ({
        userId: 'admin-1',
        tenantId: 't-1',
        companyId: 1,
        sessionScope: 'company',
        roles: ['admin'],
        permissions: ['UserBranchAccess:View', 'UserBranchAccess:Edit'],
        tenantReadOnly: false,
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        UserBranchAccessState,
        { provide: UserService, useValue: service },
        { provide: AuthSession, useValue: auth },
      ],
    });
    return { state: TestBed.inject(UserBranchAccessState), service };
  }

  it('requires at least one branch in SelectedBranches mode', () => {
    const { state, service } = setup();
    state.open(sampleUser);
    state.setMode('SelectedBranches');
    state.save();

    expect(state.validationError()).toBe('branchesRequired');
    expect(service.replaceBranchAccess).not.toHaveBeenCalled();

    state.setBranchIds([10]);
    state.save();
    expect(service.replaceBranchAccess).toHaveBeenCalledWith('u-1', {
      mode: 'SelectedBranches',
      branchIds: [10],
      expectedRevision: 1,
    });
    expect(state.active()).toBe(false);
  });

  it('preserves draft and raises conflict flag on 409', () => {
    const { state } = setup({
      replace$: throwError(() => new CommandFailure('rejected', 409, {}, [])),
    });
    state.open(sampleUser);
    state.setMode('SelectedBranches');
    state.setBranchIds([10]);
    state.save();

    expect(state.conflict()).toBe(true);
    expect(state.active()).toBe(true);
    expect(state.selectedBranchIds()).toEqual([10]);
  });
});
