import { Component, computed, inject, signal } from '@angular/core';
import { FormField, submit } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../../../shell/auth-layout.public-api';
import { FormContainer, TextField, type FieldMessages } from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import {
  createRegisterForm,
  emptyRegisterAccountDraft,
} from '../../validation/public-auth-validation';

@Component({
  imports: [FormField, RouterLink, AuthLayout, FormContainer, TextField, UiTextPipe],
  templateUrl: './register-page.html',
  styleUrl: './register-page.scss',
})
export class RegisterPage {
  private readonly service = inject(BrowserAuthService);
  private readonly locale = inject(LocalizationRuntime);
  readonly form = createRegisterForm({
    submission: { ignoreValidators: 'none', action: () => this.sendRegistration() },
  });
  readonly pending = computed(() => this.form().submitting());
  readonly feedback = signal('');
  readonly messages = computed<FieldMessages>(() => ({
    required: this.locale.translate('validation.required'),
    minlength: this.locale.translate('validation.minLength').replace('{{count}}', '3'),
    maxlength: this.locale.translate('validation.maxLength').replace('{{count}}', '50'),
    email: this.locale.translate('validation.invalidEmail'),
    policy: this.locale.translate('validation.invalidPassword'),
    mismatch: this.locale.translate('validation.passwordsMustMatch'),
  }));

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('platform-auth'),
    ]);
  }

  async register(): Promise<void> {
    await submit(this.form);
  }

  private async sendRegistration(): Promise<void> {
    this.feedback.set('');
    const value = this.form().value();
    try {
      await this.service.register({
        firstName: value.firstName.trim(),
        lastName: value.lastName.trim(),
        userName: value.userName.trim(),
        email: value.email.trim(),
        password: value.password,
        profilePicture: null,
      });
      this.feedback.set('auth.registerSuccess');
      this.form().reset({ ...emptyRegisterAccountDraft });
    } catch {
      this.feedback.set('angularAuth.unavailable');
    }
  }
}
