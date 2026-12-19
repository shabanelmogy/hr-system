import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideAppTheme } from '../../../../../theme/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { ConfirmEmailPage } from './confirm-email-page';

describe('ConfirmEmailPage', () => {
  async function setup(
    query: Record<string, string>,
    confirmEmail = vi.fn().mockResolvedValue(undefined),
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: BrowserAuthService, useValue: { confirmEmail } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(ConfirmEmailPage);
    await fixture.whenStable();
    return { fixture, owner: fixture.componentInstance, confirmEmail };
  }

  it('reports invalid link immediately without calling the API', async () => {
    const { owner, confirmEmail } = await setup({ userId: '', code: 'abc' });
    expect(owner.status()).toBe('invalid');
    expect(confirmEmail).not.toHaveBeenCalled();
  });

  it('confirms a valid email link', async () => {
    const { owner, confirmEmail } = await setup({ userId: 'u-1', code: 'ok' });
    expect(confirmEmail).toHaveBeenCalledWith({ userId: 'u-1', code: 'ok' });
    expect(owner.status()).toBe('success');
  });

  it('handles confirmation failures cleanly', async () => {
    const fail = vi.fn().mockRejectedValue(new Error('expired'));
    const failed = await setup({ userId: 'u-1', code: 'expired' }, fail);
    expect(failed.owner.status()).toBe('error');
  });
});
