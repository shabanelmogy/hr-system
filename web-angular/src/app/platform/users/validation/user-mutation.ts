import { signal } from '@angular/core';
import {
  form,
  metadata,
  REQUIRED,
  MAX_LENGTH,
  validate,
  type SchemaPathTree,
  type FormOptions,
} from '@angular/forms/signals';
import * as z from 'zod/mini';

export type UserEditorMode = 'create' | 'edit' | 'view';

export interface UserDraft extends UserIdentityDraft {
  password: string;
  confirmPassword: string;
}

export interface UserIdentityDraft {
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  roles: readonly string[];
  companyIds: readonly number[];
  defaultCompanyId: number;
}

/** Body of the existing create/update user commands (password is create-only). */
export interface UserMutation {
  readonly firstName: string;
  readonly lastName: string;
  readonly userName: string;
  readonly email: string;
  readonly roles: readonly string[];
  readonly companyIds: readonly number[];
  readonly defaultCompanyId: number;
}

export const emptyUserIdentityDraft: UserIdentityDraft = {
  firstName: '',
  lastName: '',
  userName: '',
  email: '',
  roles: [],
  companyIds: [],
  defaultCompanyId: 0,
};

export const emptyUserDraft: UserDraft = {
  ...emptyUserIdentityDraft,
  password: '',
  confirmPassword: '',
};

export const userFields = [
  'firstName',
  'lastName',
  'userName',
  'email',
  'password',
  'confirmPassword',
  'roles',
  'companyIds',
  'defaultCompanyId',
] as const;

/** Mirrors the API password policy (RegexPattern.Password); passwords are not trimmed. */
export const userPasswordPolicy =
  /^(?=.*\d)(?=.*[!@#$%^&*()[\]{}\-_+=~`|:;"'<>,./?])(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
const email = z.email();
const lengths = {
  firstName: [3, 50],
  lastName: [3, 50],
  userName: [2, 50],
  email: [1, 100],
} as const;
type TextKey = keyof typeof lengths;
const textKeys = Object.keys(lengths) as TextKey[];

export function textError(key: TextKey, value: string, emailLimit = 100): string | null {
  const text = value.trim();
  const [min, max] = key === 'email' ? [lengths.email[0], emailLimit] : lengths[key];
  if (!text) return 'required';
  // Kinds carry the limit so each field shows its own count (3/50 names, 2/50 user name, 100 email).
  if (text.length < min) return 'minLength' + min;
  if (text.length > max) return 'maxLength' + max;
  if (key === 'email' && !email.safeParse(text).success) return 'email';
  return null;
}

export function passwordError(value: string, required: boolean): string | null {
  if (!value) return required ? 'required' : null;
  if (value.length < 8) return 'passwordLength';
  if (value.length > 50) return 'passwordMaxLength';
  if (!userPasswordPolicy.test(value)) return 'passwordPolicy';
  return null;
}

export function confirmError(password: string, confirm: string): string | null {
  if (!password) return null;
  if (!confirm) return 'required';
  return confirm === password ? null : 'passwordMismatch';
}

export function rolesError(
  roles: readonly string[],
  allowed: readonly string[],
  limit = 10,
): string | null {
  if (!roles.length) return 'atLeastOneRole';
  if (roles.length > limit) return 'maxRoles';
  if (
    new Set(roles.map((role) => role.toLowerCase())).size !== roles.length ||
    roles.some((role) => !allowed.includes(role))
  )
    return 'invalidRoles';
  return null;
}

export function companiesError(ids: readonly number[], allowed: readonly number[]): string | null {
  if (!ids.length) return 'atLeastOneCompany';
  if (new Set(ids).size !== ids.length || ids.some((id) => !allowed.includes(id)))
    return 'invalidCompanies';
  return null;
}

export function defaultCompanyError(id: number, companies: readonly number[]): string | null {
  if (!id) return 'defaultCompanyRequired';
  return companies.includes(id) ? null : 'defaultCompanyMustBeSelected';
}

/** Keeps the default company inside the selected companies. */
export function repairDefaultCompany(ids: readonly number[], current: number): number {
  return ids.includes(current) ? current : (ids[0] ?? 0);
}

export interface UserFormContext {
  readonly mode: () => UserEditorMode;
  /** Edit shows the password fields only after an explicit request (web-next parity). */
  readonly passwordVisible: () => boolean;
  readonly roles: () => readonly string[];
  readonly companies: () => readonly number[];
}

export function createUserForm(context: UserFormContext, options: FormOptions<UserDraft> = {}) {
  const passwordRequired = () => context.mode() === 'create';
  const passwordChecked = () => context.mode() === 'create' || context.passwordVisible();
  return form(
    signal<UserDraft>({ ...emptyUserDraft }),
    (path) => {
      applyUserIdentityValidation(path, context);
      metadata(path.password, REQUIRED, passwordRequired);
      validate(path.password, ({ value }) => {
        const kind = passwordChecked() ? passwordError(value(), passwordRequired()) : null;
        return kind ? { kind } : undefined;
      });
      metadata(path.confirmPassword, REQUIRED, passwordRequired);
      validate(path.confirmPassword, (field) => {
        const kind = passwordChecked()
          ? confirmError(field.valueOf(path.password), field.value())
          : null;
        return kind ? { kind } : undefined;
      });
    },
    options,
  );
}

export function applyUserIdentityValidation(
  path: Pick<SchemaPathTree<UserIdentityDraft>, keyof UserIdentityDraft>,
  context: Pick<UserFormContext, 'roles' | 'companies'>,
  limits: { email: number; roles: number } = { email: 100, roles: 10 },
): void {
  for (const key of textKeys) {
    metadata(path[key], REQUIRED, () => true);
    const max = key === 'email' ? limits.email : lengths[key][1];
    if (Number.isFinite(max)) metadata(path[key], MAX_LENGTH, () => max);
    validate(path[key], ({ value }) => {
      const kind = textError(key, value(), limits.email);
      return kind ? { kind } : undefined;
    });
  }
  metadata(path.roles, REQUIRED, () => true);
  validate(path.roles, ({ value }) => {
    const kind = rolesError(value(), context.roles(), limits.roles);
    return kind ? { kind } : undefined;
  });
  metadata(path.companyIds, REQUIRED, () => true);
  validate(path.companyIds, ({ value }) => {
    const kind = companiesError(value(), context.companies());
    return kind ? { kind } : undefined;
  });
  metadata(path.defaultCompanyId, REQUIRED, () => true);
  validate(path.defaultCompanyId, (field) => {
    const kind = defaultCompanyError(field.value(), field.valueOf(path.companyIds));
    return kind ? { kind } : undefined;
  });
}

export function userIdentityPayload(draft: UserIdentityDraft): UserMutation {
  return {
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    userName: draft.userName.trim(),
    email: draft.email.trim(),
    roles: [...draft.roles],
    companyIds: [...draft.companyIds],
    defaultCompanyId: draft.defaultCompanyId,
  };
}

export interface ParsedUserDraft {
  readonly mutation: UserMutation;
  /** Present for create, and for edit only when the password fields were opened and filled. */
  readonly password: string | null;
}

export function parseUserDraft(
  draft: UserDraft,
  mode: Exclude<UserEditorMode, 'view'>,
  passwordVisible: boolean,
  roles: readonly string[],
  companies: readonly number[],
): ParsedUserDraft {
  const checkPassword = mode === 'create' || passwordVisible;
  if (
    textKeys.some((key) => textError(key, draft[key])) ||
    rolesError(draft.roles, roles) ||
    companiesError(draft.companyIds, companies) ||
    defaultCompanyError(draft.defaultCompanyId, draft.companyIds) ||
    (checkPassword &&
      (passwordError(draft.password, mode === 'create') ||
        confirmError(draft.password, draft.confirmPassword)))
  )
    throw Error('Invalid user draft');
  return {
    mutation: userIdentityPayload(draft),
    password: checkPassword && draft.password ? draft.password : null,
  };
}

export const userDraftKey = (draft: UserDraft): string =>
  JSON.stringify({
    ...draft,
    roles: [...draft.roles].sort(),
    companyIds: [...draft.companyIds].sort((a, b) => a - b),
  });
