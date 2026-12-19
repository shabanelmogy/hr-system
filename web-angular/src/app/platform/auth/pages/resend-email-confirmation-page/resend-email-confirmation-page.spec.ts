import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideAppTheme } from '../../../../../theme/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { ResendEmailConfirmationPage } from './resend-email-confirmation-page';

describe('ResendEmailConfirmationPage', () => {
  async function setup() {
    const resendEmailConfirmation = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: BrowserAuthService, useValue: { resendEmailConfirmation } },
      ],
    });
    const fixture = TestBed.createComponent(ResendEmailConfirmationPage);
    await fixture.whenStable();
    return { fixture, owner: fixture.componentInstance, resendEmailConfirmation };
  }

  it('blocks invalid emails and sends trimmed valid addresses', async () => {
    const { owner, resendEmailConfirmation } = await setup();
    owner.form.email().value.set('invalid');
    await owner.resend();
    expect(resendEmailConfirmation).not.toHaveBeenCalled();

    owner.form.email().value.set('  user@example.test  ');
    await owner.resend();
    expect(resendEmailConfirmation).toHaveBeenCalledWith('user@example.test');
    expect(owner.feedback()).toBe('auth.confirmationEmailSent');
  });
});
