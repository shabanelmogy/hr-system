import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideAppTheme } from '../../../../../theme/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { AcceptInvitationPage } from './accept-invitation-page';

describe('AcceptInvitationPage', () => {
  async function setup(query: Record<string, string>) {
    const acceptInvitation = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: BrowserAuthService, useValue: { acceptInvitation } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(AcceptInvitationPage);
    await fixture.whenStable();
    return { fixture, owner: fixture.componentInstance, acceptInvitation };
  }

  it('rejects an invalid invitation link without dispatching', async () => {
    const { owner, acceptInvitation } = await setup({ invitationId: 'bad', token: '' });
    expect(owner.linkValid).toBe(false);
    expect(owner.feedback()).toBe('auth.invalidInvitationLink');
    await owner.accept();
    expect(acceptInvitation).not.toHaveBeenCalled();
  });

  it('validates password policy and confirmation before submitting', async () => {
    const { owner, acceptInvitation } = await setup({
      invitationId: '11111111-1111-1111-1111-111111111111',
      token: 'valid-token',
    });
    owner.form.password().value.set('weak');
    owner.form.confirmPassword().value.set('mismatch');
    await owner.accept();
    expect(acceptInvitation).not.toHaveBeenCalled();

    owner.form.password().value.set('Strong!123');
    owner.form.confirmPassword().value.set('Strong!123');
    await owner.accept();
    expect(acceptInvitation).toHaveBeenCalledWith({
      invitationId: '11111111-1111-1111-1111-111111111111',
      token: 'valid-token',
      password: 'Strong!123',
    });
    expect(owner.completed()).toBe(true);
    expect(owner.feedback()).toBe('auth.invitationAccepted');
  });
});
