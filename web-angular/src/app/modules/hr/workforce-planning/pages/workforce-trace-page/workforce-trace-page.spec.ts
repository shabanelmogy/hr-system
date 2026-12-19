import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ERP_API_ORIGIN } from '../../../../../config/api-origin';
import { AuthSession, type Session } from '../../../../../platform/auth/session.public-api';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { WorkforceTracePage } from './workforce-trace-page';
import { workforceGrants } from '../../policy.public-api';

describe('WorkforceTracePage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    const session: Session = {
      ...sessionFixture,
      permissions: [workforceGrants.viewTrace],
    };
    await TestBed.configureTestingModule({
      imports: [WorkforceTracePage],
      providers: [
        provideAppTheme(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://api.example.test' },
        { provide: AuthSession, useValue: { readIdentity: () => session } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads hiring trace lineage by application id', async () => {
    const fixture = TestBed.createComponent(WorkforceTracePage);
    fixture.detectChanges();
    http.expectOne((r) => r.url.endsWith('/api/v1/fiscal-years/lookup')).flush([]);
    fixture.componentInstance.rootId.set('42');
    const pending = fixture.componentInstance.loadTrace();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/workforce-planning/trace/application/42'))
      .flush({
        nodes: [
          {
            key: 'plan-1',
            kind: 'Plan',
            title: 'WP-2027-01',
            status: 'Approved',
            occurredOn: null,
            fiscalCost: null,
            currencyCode: null,
          },
        ],
        edges: [],
      });
    await pending;
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('WP-2027-01');
  });
});
