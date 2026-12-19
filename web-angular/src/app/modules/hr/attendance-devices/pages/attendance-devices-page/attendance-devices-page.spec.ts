import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { AttendanceDeviceService } from '../../services/attendance-device-service';
import { AttendanceDevicesPage } from './attendance-devices-page';

describe('AttendanceDevicesPage', () => {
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

  it('loads devices and gates row actions by permission', async () => {
    const actor = signal({
      ...sessionFixture,
      permissions: ['AttendanceDevices:View', 'AttendanceDevices:Edit', 'AttendanceDevices:Test'],
    });
    const service = {
      devices: vi.fn().mockReturnValue(
        of({
          items: [
            {
              id: 1,
              name: 'Main Gate',
              providerId: 'zkteco-com',
              host: '10.0.0.5',
              port: 4370,
              timeZoneId: 'UTC',
              enabled: true,
              hasCredentials: true,
              rowVersion: 'v1',
            },
          ],
          metaData: { totalCount: 1, totalPages: 1, hasNext: false },
        }),
      ),
      providers: vi.fn().mockReturnValue(of([])),
      branches: vi.fn().mockReturnValue(of([])),
      agents: vi.fn().mockReturnValue(of([])),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: AuthSession, useValue: { readIdentity: actor } },
        { provide: AttendanceDeviceService, useValue: service },
      ],
    });
    const fixture = TestBed.createComponent(AttendanceDevicesPage);
    await fixture.whenStable();
    const row = fixture.componentInstance.workspace.source().result?.rows[0];
    expect(row).toBeDefined();
    expect(fixture.componentInstance.actions(row!).map((a) => a.id)).toEqual([
      'view',
      'edit',
      'test',
    ]);
  });
});
