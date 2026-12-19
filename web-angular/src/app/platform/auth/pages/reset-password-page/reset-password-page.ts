import { Component, computed, inject, signal } from '@angular/core';
import { FormField, submit } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthLayout } from '../../../../shell/auth-layout.public-api';
import { FormContainer, TextField, type FieldMessages } from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { createResetPasswordForm, isValidEmail } from '../../validation/public-auth-validation';

@Component({
  imports: [FormField, RouterLink, AuthLayout, FormContainer, TextField, UiTextPipe],
  templateUrl: './reset-password-page.html',
  styleUrl: './reset-password-page.scss',
})
export class ResetPasswordPage {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(BrowserAuthService);
  private readonly locale = inject(LocalizationRuntime);
  readonly email = (this.route.snapshot.queryParamMap.get('email') ?? '').trim();
  readonly code = (this.route.snapshot.queryParamMap.get('code') ?? '').trim();
  readonly linkValid = isValidEmail(this.email) && this.code.length > 0;
  readonly form = createResetPasswordForm({
    submission: { ignoreValidators: 'none', action: () => this.sendReset() },
  });
  readonly pending = computed(() => this.form().submitting());
  readonly completed = signal(false);
  readonly feedback = signal(this.linkValid ? '' : 'auth.invalidResetLink');
  readonly feedbackScope = computed<'core' | 'platform-auth'>(() =>
    this.completed() ? 'core' : 'platform-auth',
  );
  readonly feedbackKind = computed<'error' | 'success'>(() =>
    this.completed() ? 'success' : 'error',
  );
  readonly messages = computed<FieldMessages>(() => ({
    required: this.locale.translate('validation.required'),
    maxlength: this.locale.translate('validation.maxLength').replace('{{count}}', '128'),
    policy: this.locale.translate('validation.invalidPassword'),
    mismatch: this.locale.translate('validation.passwordsMustMatch'),
  }));

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('platform-auth'),
    ]);
  }

  async reset(): Promise<void> {
    if (!this.linkValid || this.completed()) return;
    await submit(this.form);
  }

  private async sendReset(): Promise<void> {
    if (!this.linkValid || this.completed()) {
      this.feedback.set('auth.invalidResetLink');
      return;
    }
    this.feedback.set('');
    try {
      await this.service.resetPassword({
        email: this.email,
        code: this.code,
        newPassword: this.form().value().newPassword,
      });
      this.completed.set(true);
      this.feedback.set('messages.success');
      this.form().reset({ newPassword: '', confirmPassword: '' });
    } catch {
      this.feedback.set('angularAuth.unavailable');
    }
  }
}
