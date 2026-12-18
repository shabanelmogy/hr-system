import {
  companiesError,
  confirmError,
  defaultCompanyError,
  emptyUserDraft,
  parseUserDraft,
  passwordError,
  repairDefaultCompany,
  rolesError,
  textError,
} from './user-mutation';

const draft = {
  ...emptyUserDraft,
  firstName: ' Sara ',
  lastName: 'Hassan',
  userName: 'sara',
  email: 'sara@example.test',
  password: 'Strong#123',
  confirmPassword: 'Strong#123',
  roles: ['admin'],
  companyIds: [1, 2],
  defaultCompanyId: 2,
};

describe('User form rules (web-next parity)', () => {
  it('applies per-field text limits', () => {
    expect(textError('firstName', 'Sa')).toBe('minLength3');
    expect(textError('userName', 'Sa')).toBeNull();
    expect(textError('userName', 'S')).toBe('minLength2');
    expect(textError('lastName', 'x'.repeat(51))).toBe('maxLength50');
    expect(textError('email', 'not-an-email')).toBe('email');
    expect(textError('email', '  ')).toBe('required');
  });

  it('enforces the API password policy and confirmation', () => {
    expect(passwordError('', true)).toBe('required');
    expect(passwordError('', false)).toBeNull();
    expect(passwordError('Ab1!', true)).toBe('passwordLength');
    expect(passwordError('abcdefgh1!', true)).toBe('passwordPolicy');
    expect(passwordError('Strong#123', true)).toBeNull();
    expect(confirmError('Strong#123', '')).toBe('required');
    expect(confirmError('Strong#123', 'Other#123')).toBe('passwordMismatch');
  });

  it('validates role, company and default company selections', () => {
    expect(rolesError([], ['admin'])).toBe('atLeastOneRole');
    expect(rolesError(['ghost'], ['admin'])).toBe('invalidRoles');
    expect(companiesError([], [1])).toBe('atLeastOneCompany');
    expect(companiesError([3], [1])).toBe('invalidCompanies');
    expect(defaultCompanyError(0, [1])).toBe('defaultCompanyRequired');
    expect(defaultCompanyError(3, [1])).toBe('defaultCompanyMustBeSelected');
    expect(repairDefaultCompany([4, 5], 9)).toBe(4);
    expect(repairDefaultCompany([], 9)).toBe(0);
  });

  it('builds the command body and sends a password only when it applies', () => {
    const created = parseUserDraft(draft, 'create', false, ['admin'], [1, 2]);
    expect(created.mutation.firstName).toBe('Sara');
    expect(created.password).toBe('Strong#123');
    const edited = parseUserDraft(
      { ...draft, password: '', confirmPassword: '' },
      'edit',
      false,
      ['admin'],
      [1, 2],
    );
    expect(edited.password).toBeNull();
    expect(() =>
      parseUserDraft({ ...draft, confirmPassword: 'x' }, 'edit', true, ['admin'], [1, 2]),
    ).toThrow();
    expect(() =>
      parseUserDraft({ ...draft, password: '' }, 'create', false, ['admin'], [1, 2]),
    ).toThrow();
  });
});
