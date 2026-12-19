import { Component, computed, inject, signal } from '@angular/core';
import { FormField, submit } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthLayout } from '../../../../shell/auth-layout.public-api';
import { FormContainer, TextField, type FieldMessages } from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { createAcceptInvitationForm, isValidUuid } from '../../validation/public-auth-validation';

@Component({
  imports: [FormField, RouterLink, AuthLayout, FormContainer, TextField, UiTextPipe],
  templateUrl: './accept-invitation-page.html',
  styleUrl: './accept-invitation-page.scss',
})
export class AcceptInvitationPage {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(BrowserAuthService);
  private readonly locale = inject(LocalizationRuntime);
  readonly invitationId = (this.route.snapshot.queryParamMap.get('invitationId') ?? '').trim();
  readonly token = (this.route.snapshot.queryParamMap.get('token') ?? '').trim();
  readonly linkValid = isValidUuid(this.invitationId) && this.token.length > 0;
  readonly form = createAcceptInvitationForm({
    submission: { ignoreValidators: 'none', action: () => this.sendAcceptance() },
  });
  readonly pending = computed(() => this.form().submitting());
  readonly completed = signal(false);
  readonly feedback = signal(this.linkValid ? '' : 'auth.invalidInvitationLink');
  readonly feedbackKind = computed<'error' | 'success'>(() =>
    this.completed() ? 'success' : 'error',
  );
  readonly messages = computed<FieldMessages>(() => ({
    required: this.locale.translate('validation.required'),
    maxlength: this.locale.translate('validation.maxLength').replace('{{count}}', '50'),
    policy: this.locale.translate('validation.invalidPassword'),
    mismatch: this.locale.translate('validation.passwordsMustMatch'),
  }));

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('platform-auth'),
    ]);
  }

  async accept(): Promise<void> {
    if (!this.linkValid || this.completed()) return;
    await submit(this.form);
  }

  private async sendAcceptance(): Promise<void> {
    if (!this.linkValid || this.completed()) {
      this.feedback.set('auth.invalidInvitationLink');
      return;
    }
    this.feedback.set('');
    try {
      await this.service.acceptInvitation({
        invitationId: this.invitationId,
        token: this.token,
        password: this.form().value().password,
      });
      this.completed.set(true);
      this.feedback.set('auth.invitationAccepted');
      this.form().reset({ password: '', confirmPassword: '' });
    } catch {
      this.feedback.set('angularAuth.unavailable');
    }
  }
}
