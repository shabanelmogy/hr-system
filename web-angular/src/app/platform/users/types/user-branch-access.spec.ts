import { describe, expect, it } from 'vitest';
import { parseUserBranchAccess } from './user-branch-access';

describe('parseUserBranchAccess', () => {
  it('parses a valid UserBranchAccess payload', () => {
    const parsed = parseUserBranchAccess({
      userId: 'user-1',
      userName: 'ali',
      companyId: 2,
      companyName: 'Main Co',
      mode: 'SelectedBranches',
      selectedBranchIds: [10, 20],
      revision: 3,
      availableBranches: [
        { branchId: 10, code: 'CAI', nameEn: 'Cairo', nameAr: 'القاهرة', isActive: true },
        { branchId: 20, code: 'ALX', nameEn: 'Alex', nameAr: 'الإسكندرية', isActive: true },
      ],
    });

    expect(parsed.mode).toBe('SelectedBranches');
    expect(parsed.selectedBranchIds).toEqual([10, 20]);
    expect(parsed.revision).toBe(3);
  });

  it('rejects invalid mode values', () => {
    expect(() =>
      parseUserBranchAccess({
        userId: 'user-1',
        userName: 'ali',
        companyId: 2,
        companyName: 'Main Co',
        mode: 'InvalidMode',
        selectedBranchIds: [],
        revision: 0,
        availableBranches: [],
      }),
    ).toThrow();
  });
});
