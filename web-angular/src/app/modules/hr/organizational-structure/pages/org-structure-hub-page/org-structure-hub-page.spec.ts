import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { OrgStructureHubPage } from './org-structure-hub-page';

describe('OrgStructureHubPage', () => {
  it('lists all six remaining HR organizational structure resources', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideAppTheme()],
    });
    const fixture = TestBed.createComponent(OrgStructureHubPage);
    await fixture.whenStable();
    const ids = fixture.componentInstance.items().map((item) => item.id);
    expect(ids).toEqual([
      'departments',
      'divisions',
      'job-levels',
      'job-titles',
      'job-descriptions',
      'positions',
    ]);
  });
});
