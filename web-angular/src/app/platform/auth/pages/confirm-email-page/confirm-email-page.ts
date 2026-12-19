import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthLayout } from '../../../../shell/auth-layout.public-api';
import { FeedbackState } from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';

type ConfirmEmailStatus = 'loading' | 'success' | 'error' | 'invalid';

@Component({
  imports: [AuthLayout, FeedbackState, UiTextPipe],
  templateUrl: './confirm-email-page.html',
})
export class ConfirmEmailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(BrowserAuthService);
  private readonly locale = inject(LocalizationRuntime);
  readonly status = signal<ConfirmEmailStatus>('loading');
  readonly feedbackKind = computed<'loading' | 'empty' | 'error'>(() =>
    this.status() === 'loading' ? 'loading' : this.status() === 'success' ? 'empty' : 'error',
  );
  readonly tone = computed<'success' | 'danger'>(() =>
    this.status() === 'success' ? 'success' : 'danger',
  );
  readonly messageKey = computed(() => {
    switch (this.status()) {
      case 'loading':
        return 'auth.confirmingEmail';
      case 'success':
        return 'auth.emailConfirmed';
      case 'error':
        return 'auth.emailConfirmationFailed';
      case 'invalid':
        return 'auth.invalidEmailConfirmationLink';
    }
  });

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('platform-auth'),
    ]);
    void this.verifyEmail();
  }

  returnToLogin(): void {
    void this.router.navigateByUrl('/login');
  }

  private async verifyEmail(): Promise<void> {
    const userId = (this.route.snapshot.queryParamMap.get('userId') ?? '').trim();
    const code = (this.route.snapshot.queryParamMap.get('code') ?? '').trim();
    if (!userId || !code) {
      this.status.set('invalid');
      return;
    }
    try {
      await this.service.confirmEmail({ userId, code });
      this.status.set('success');
    } catch {
      this.status.set('error');
    }
  }
}
