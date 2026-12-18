import { computed, inject, Injectable } from '@angular/core';
import { LocalizationRuntime } from '../../localization/public-api';
import type { FieldMessages } from '../../../shared/ui/public-api';

/** Field messages for the user form, from the existing web catalog (`users.*`, `validation.*`). */
@Injectable()
export class UserFormPresentation {
  readonly locale = inject(LocalizationRuntime);
  readonly messages = computed<FieldMessages>(() => ({
    required: this.core('validation.required'),
    minLength2: this.core('validation.minLength', { count: 2 }),
    minLength3: this.core('validation.minLength', { count: 3 }),
    maxLength50: this.core('validation.maxLength', { count: 50 }),
    maxLength100: this.core('validation.maxLength', { count: 100 }),
    email: this.core('validation.invalidEmail'),
    passwordLength: this.core('validation.min8Chars'),
    passwordMaxLength: this.core('validation.maxLength', { count: 50 }),
    passwordPolicy: this.core('validation.invalidPassword'),
    passwordMismatch: this.core('validation.passwordsMustMatch'),
    atLeastOneRole: this.text('atLeastOneRole'),
    maxRoles: this.text('maxRoles', { count: 10 }),
    invalidRoles: this.core('validation.invalidValues'),
    atLeastOneCompany: this.text('atLeastOneCompany'),
    invalidCompanies: this.core('validation.invalidValues'),
    defaultCompanyRequired: this.text('defaultCompanyRequired'),
    defaultCompanyMustBeSelected: this.text('defaultCompanyMustBeSelected'),
  }));
  text(key: string, options: Record<string, unknown> = {}): string {
    return this.locale.translate('users.' + key, 'platform-auth', options);
  }
  core(key: string, options: Record<string, unknown> = {}): string {
    return this.locale.translate(key, 'core', options);
  }
}
