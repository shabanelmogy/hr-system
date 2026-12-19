import { signal } from '@angular/core';
import {
  form,
  MAX_LENGTH,
  metadata,
  REQUIRED,
  validate,
  type FormOptions,
} from '@angular/forms/signals';

export const passwordPolicyPattern =
  /^(?=.*\d)(?=.*[!@#$%^&*()[\]{}\-_+=~`|:;"'<>,./?])(?=.*[a-z])(?=.*[A-Z]).{8,}$/;

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidPassword(value: string): boolean {
  return passwordPolicyPattern.test(value);
}

export function isValidUuid(value: string): boolean {
  return uuidPattern.test(value.trim());
}

export function isValidEmail(value: string): boolean {
  return emailPattern.test(value.trim());
}

export type AcceptInvitationDraft = { password: string; confirmPassword: string };
export function createAcceptInvitationForm(options: FormOptions<AcceptInvitationDraft> = {}) {
  return form(
    signal<AcceptInvitationDraft>({ password: '', confirmPassword: '' }),
    (path) => {
      metadata(path.password, REQUIRED, () => true);
      metadata(path.password, MAX_LENGTH, () => 50);
      metadata(path.confirmPassword, REQUIRED, () => true);
      metadata(path.confirmPassword, MAX_LENGTH, () => 50);
      validate(path.password, ({ value }) => {
        const password = value();
        if (!password) return { kind: 'required' };
        if (password.length > 50) return { kind: 'maxlength', requiredLength: 50 };
        if (password.length < 8 || !isValidPassword(password)) return { kind: 'policy' };
        return undefined;
      });
      validate(path.confirmPassword, (context) => {
        const confirmation = context.value();
        if (!confirmation) return { kind: 'required' };
        if (confirmation !== context.valueOf(path.password)) return { kind: 'mismatch' };
        return undefined;
      });
    },
    options,
  );
}

export type ResetPasswordDraft = { newPassword: string; confirmPassword: string };
export function createResetPasswordForm(options: FormOptions<ResetPasswordDraft> = {}) {
  return form(
    signal<ResetPasswordDraft>({ newPassword: '', confirmPassword: '' }),
    (path) => {
      metadata(path.newPassword, REQUIRED, () => true);
      metadata(path.newPassword, MAX_LENGTH, () => 128);
      metadata(path.confirmPassword, REQUIRED, () => true);
      metadata(path.confirmPassword, MAX_LENGTH, () => 128);
      validate(path.newPassword, ({ value }) => {
        const password = value();
        if (!password) return { kind: 'required' };
        if (password.length > 128) return { kind: 'maxlength', requiredLength: 128 };
        if (password.length < 8 || !isValidPassword(password)) return { kind: 'policy' };
        return undefined;
      });
      validate(path.confirmPassword, (context) => {
        const confirmation = context.value();
        if (!confirmation) return { kind: 'required' };
        if (confirmation !== context.valueOf(path.newPassword)) return { kind: 'mismatch' };
        return undefined;
      });
    },
    options,
  );
}

export function createResendConfirmationForm(options: FormOptions<{ email: string }> = {}) {
  return form(
    signal({ email: '' }),
    (path) => {
      metadata(path.email, REQUIRED, () => true);
      validate(path.email, ({ value }) => {
        const text = value().trim();
        if (!text) return { kind: 'required' };
        return isValidEmail(text) ? undefined : { kind: 'email' };
      });
    },
    options,
  );
}

export type RegisterAccountDraft = {
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  password: string;
  confirmPassword: string;
};
export const emptyRegisterAccountDraft: RegisterAccountDraft = {
  firstName: '',
  lastName: '',
  userName: '',
  email: '',
  password: '',
  confirmPassword: '',
};
export function createRegisterForm(options: FormOptions<RegisterAccountDraft> = {}) {
  return form(
    signal<RegisterAccountDraft>({ ...emptyRegisterAccountDraft }),
    (path) => {
      for (const field of [path.firstName, path.lastName, path.userName]) {
        metadata(field, REQUIRED, () => true);
        metadata(field, MAX_LENGTH, () => 50);
        validate(field, ({ value }) => {
          const text = value().trim();
          if (!text) return { kind: 'required' };
          if (text.length < 3) return { kind: 'minlength', requiredLength: 3 };
          if (text.length > 50) return { kind: 'maxlength', requiredLength: 50 };
          return undefined;
        });
      }
      metadata(path.email, REQUIRED, () => true);
      validate(path.email, ({ value }) => {
        const text = value().trim();
        if (!text) return { kind: 'required' };
        return isValidEmail(text) ? undefined : { kind: 'email' };
      });
      metadata(path.password, REQUIRED, () => true);
      metadata(path.password, MAX_LENGTH, () => 50);
      metadata(path.confirmPassword, REQUIRED, () => true);
      metadata(path.confirmPassword, MAX_LENGTH, () => 50);
      validate(path.password, ({ value }) => {
        const password = value();
        if (!password) return { kind: 'required' };
        if (password.length > 50) return { kind: 'maxlength', requiredLength: 50 };
        if (password.length < 8 || !isValidPassword(password)) return { kind: 'policy' };
        return undefined;
      });
      validate(path.confirmPassword, (context) => {
        const confirmation = context.value();
        if (!confirmation) return { kind: 'required' };
        if (confirmation !== context.valueOf(path.password)) return { kind: 'mismatch' };
        return undefined;
      });
    },
    options,
  );
}
