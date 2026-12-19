import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { AppointmentService } from '../../services/appointment-service';
import { AppointmentsPage } from './appointments-page';

describe('AppointmentsPage', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {
          /* jsdom stub */
        }
        unobserve(): void {
          /* jsdom stub */
        }
        disconnect(): void {
          /* jsdom stub */
        }
      },
    );
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      media: '',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads appointments and enforces permission flags for actions', async () => {
    const actor = signal({
      ...sessionFixture,
      permissions: ['Appointments:View', 'Appointments:Create', 'Appointments:Edit'],
    });
    const list = vi.fn().mockReturnValue(
      of([
        {
          id: 10,
          text: 'Quarterly Review',
          start: '2026-12-15T09:00:00.000Z',
          end: '2026-12-15T10:30:00.000Z',
          isAllDay: false,
        },
      ]),
    );
    TestBed.configureTestingModule({
      providers: [
        provideAppTheme(),
        { provide: AuthSession, useValue: { readIdentity: actor } },
        {
          provide: AppointmentService,
          useValue: { list, create: vi.fn(), update: vi.fn(), delete: vi.fn() },
        },
      ],
    });
    const fixture = TestBed.createComponent(AppointmentsPage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    expect(list).toHaveBeenCalled();
    expect(page.workspace.filteredRows().length).toBe(1);
    expect(page.workspace.canCreate()).toBe(true);
    expect(page.workspace.canEdit()).toBe(true);
    expect(page.workspace.canDelete()).toBe(false);
    const ids = page.actions(page.workspace.filteredRows()[0]!).map((a) => a.id);
    expect(ids).toEqual(['view', 'edit']);
  });
});
