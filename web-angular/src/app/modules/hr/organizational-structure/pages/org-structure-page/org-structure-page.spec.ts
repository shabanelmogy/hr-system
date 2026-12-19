import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { OrgStructureService } from '../../services/org-structure-service';
import { OrgStructurePage } from './org-structure-page';

describe('OrgStructurePage', () => {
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

  afterEach(() => vi.unstubAllGlobals());

  it('loads job descriptions and exposes approve/reject actions only for draft records', async () => {
    const actor = signal({
      ...sessionFixture,
      permissions: [
        'OrganizationalStructure:View',
        'OrganizationalStructure:ApproveJobDescriptions',
      ],
    });
    const service = {
      page: vi.fn().mockReturnValue(
        of({
          items: [
            {
              id: 1,
              resource: 'job-descriptions',
              code: 'JD-1',
              nameEn: 'Draft JD',
              nameAr: 'مسودة',
              isDeleted: false,
              jobDescriptionStatus: 0,
            },
          ],
          metaData: { totalCount: 1, totalPages: 1, hasNext: false },
        }),
      ),
      detail: vi.fn(),
      lookup: vi.fn().mockReturnValue(of([])),
      branchLookup: vi.fn().mockReturnValue(of([])),
      costCenterLookup: vi.fn().mockReturnValue(of([])),
      save: vi.fn(),
      lifecycle: vi.fn(),
      approveJobDescription: vi.fn(),
      rejectJobDescription: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: AuthSession, useValue: { readIdentity: actor } },
        { provide: OrgStructureService, useValue: service },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { resource: 'job-descriptions' } } },
        },
      ],
    });
    const fixture = TestBed.createComponent(OrgStructurePage);
    await fixture.whenStable();
    const page = fixture.componentInstance;
    expect(page.workspace.resource()).toBe('job-descriptions');
    const row = page.workspace.source().result?.rows[0];
    expect(row).toBeDefined();
    expect(page.actions(row!).map((action) => action.id)).toEqual(['view', 'approve', 'reject']);
  });
});
