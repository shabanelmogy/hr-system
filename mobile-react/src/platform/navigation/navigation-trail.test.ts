import { ROUTES } from '@/src/core/constants/routes';
import { getCompactTrail, getNavigationTrail, getPageTitleKey } from './navigation-trail';

describe('navigation trail', () => {
  it('names the current page from the last trail item', () => {
    expect(getPageTitleKey(ROUTES.basicData.countries)).toBe('countries.title');
    expect(getPageTitleKey(`${ROUTES.tenantManagement}/`)).toBe('navigation.tenantManagement');
    expect(getPageTitleKey(ROUTES.home)).toBe('navigation.home');
  });

  it('has no title for an unregistered path', () => {
    expect(getPageTitleKey('/unknown-page')).toBeNull();
  });

  it('keeps only ancestors on compact widths and drops a Home-only row', () => {
    const countries = getNavigationTrail(ROUTES.basicData.countries)!;
    expect(getCompactTrail(countries).map((item) => item.key)).toEqual(['home', 'basic-data', 'geographical-information']);
    expect(getCompactTrail(getNavigationTrail(ROUTES.tenantManagement)!)).toEqual([]);
    expect(getCompactTrail(getNavigationTrail(ROUTES.home)!)).toEqual([]);
  });
});
