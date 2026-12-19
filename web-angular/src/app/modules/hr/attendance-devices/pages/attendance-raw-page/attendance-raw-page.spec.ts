import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { AttendanceDeviceService } from '../../services/attendance-device-service';
import { AttendanceRawPage } from './attendance-raw-page';

describe('AttendanceRawPage', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {
          /* stub */
        }
        unobserve(): void {
          /* stub */
        }
        disconnect(): void {
          /* stub */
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
  afterEach(() => vi.unstubAllGlobals());

  it('loads raw users when route data kind is users', async () => {
    const actor = signal({
      ...sessionFixture,
      permissions: ['AttendanceDevices:View', 'AttendanceDevices:ViewRaw'],
    });
    const rawUsers = vi.fn().mockReturnValue(
      of({
        items: [
          {
            id: 1,
            deviceId: 1,
            deviceName: 'Main Gate',
            externalCode: 'E001',
            name: 'Ali',
            pulledAtUtc: '2026-12-01T08:00:00Z',
          },
        ],
        metaData: { totalCount: 1, totalPages: 1, hasNext: false },
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: AuthSession, useValue: { readIdentity: actor } },
        {
          provide: AttendanceDeviceService,
          useValue: { rawUsers, rawPunches: vi.fn(), pullRuns: vi.fn() },
        },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { kind: 'users' } } } },
      ],
    });
    const fixture = TestBed.createComponent(AttendanceRawPage);
    await fixture.whenStable();
    expect(rawUsers).toHaveBeenCalled();
    expect(fixture.componentInstance.source().result?.rows.length).toBe(1);
  });
});
