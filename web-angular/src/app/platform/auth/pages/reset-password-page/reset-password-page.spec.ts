import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideAppTheme } from '../../../../../theme/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { ResetPasswordPage } from './reset-password-page';

describe('ResetPasswordPage', () => {
  async function setup(query: Record<string, string>) {
    const resetPassword = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: BrowserAuthService, useValue: { resetPassword } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(ResetPasswordPage);
    await fixture.whenStable();
    return { fixture, owner: fixture.componentInstance, resetPassword };
  }

  it('rejects missing or invalid reset link parameters', async () => {
    const { owner, resetPassword } = await setup({ email: 'not-an-email', code: '' });
    expect(owner.linkValid).toBe(false);
    expect(owner.feedback()).toBe('auth.invalidResetLink');
    await owner.reset();
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it('submits a valid reset password request and reports success', async () => {
    const { owner, resetPassword } = await setup({
      email: 'user@example.test',
      code: 'reset-123',
    });
    owner.form.newPassword().value.set('Strong!123');
    owner.form.confirmPassword().value.set('Strong!123');
    await owner.reset();
    expect(resetPassword).toHaveBeenCalledWith({
      email: 'user@example.test',
      code: 'reset-123',
      newPassword: 'Strong!123',
    });
    expect(owner.completed()).toBe(true);
    expect(owner.feedback()).toBe('messages.success');
    expect(owner.feedbackScope()).toBe('core');
  });
});
