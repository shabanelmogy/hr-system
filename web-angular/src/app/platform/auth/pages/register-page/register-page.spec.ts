import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideAppTheme } from '../../../../../theme/public-api';
import { BrowserAuthService } from '../../services/browser-auth-service';
import { RegisterPage } from './register-page';

describe('RegisterPage', () => {
  async function setup() {
    const register = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: BrowserAuthService, useValue: { register } },
      ],
    });
    const fixture = TestBed.createComponent(RegisterPage);
    await fixture.whenStable();
    return { fixture, owner: fixture.componentInstance, register };
  }

  it('validates fields and submits a trimmed registration payload', async () => {
    const { owner, register } = await setup();
    await owner.register();
    expect(register).not.toHaveBeenCalled();

    owner.form.firstName().value.set('  Ada  ');
    owner.form.lastName().value.set('  Lovelace ');
    owner.form.userName().value.set(' adalove ');
    owner.form.email().value.set(' ada@example.test ');
    owner.form.password().value.set('Strong!123');
    owner.form.confirmPassword().value.set('Strong!123');
    await owner.register();
    expect(register).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      userName: 'adalove',
      email: 'ada@example.test',
      password: 'Strong!123',
      profilePicture: null,
    });
    expect(owner.feedback()).toBe('auth.registerSuccess');
  });
});
