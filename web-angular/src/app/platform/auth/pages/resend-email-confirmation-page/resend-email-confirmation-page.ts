import { Component, computed, inject, signal } from '@angular/core';
import { FormField, submit } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { AuthLayout } from '../../../../shell/auth-layout.public-api';
import { FormContainer, TextField } from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { createResendConfirmationForm } from '../../validation/public-auth-validation';

@Component({
  imports: [FormField, RouterLink, AuthLayout, FormContainer, TextField, UiTextPipe],
  templateUrl: './resend-email-confirmation-page.html',
  styleUrl: './resend-email-confirmation-page.scss',
})
export class ResendEmailConfirmationPage {
  private readonly service = inject(BrowserAuthService);
  private readonly locale = inject(LocalizationRuntime);
  readonly form = createResendConfirmationForm({
    submission: { ignoreValidators: 'none', action: () => this.sendConfirmation() },
  });
  readonly pending = computed(() => this.form().submitting());
  readonly feedback = signal('');
  readonly messages = computed(() => ({
    required: this.locale.translate('validation.required'),
    email: this.locale.translate('validation.invalidEmail'),
  }));

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('platform-auth'),
    ]);
  }

  async resend(): Promise<void> {
    await submit(this.form);
  }

  private async sendConfirmation(): Promise<void> {
    this.feedback.set('');
    try {
      await this.service.resendEmailConfirmation(this.form().value().email.trim());
      this.feedback.set('auth.confirmationEmailSent');
      this.form().reset({ email: '' });
    } catch {
      this.feedback.set('angularAuth.unavailable');
    }
  }
}
