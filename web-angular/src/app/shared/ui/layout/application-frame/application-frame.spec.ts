import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { provideAppTheme } from '../../../../../theme/public-api';
import { WorkspacePageTitle } from '../workspace-page-title';
import { ApplicationFrame } from './application-frame';

describe('Responsive shared application frame', () => {
  // jsdom has no layout/ResizeObserver; real resizing and scrolling are verified in Chrome.
  beforeEach(() =>
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    ),
  );
  afterEach(() => vi.unstubAllGlobals());
  it('resets expanded navigation across viewport changes and emits real navigation actions', async () => {
    const viewport = new BehaviorSubject<BreakpointState>({ matches: true, breakpoints: {} });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        { provide: BreakpointObserver, useValue: { observe: () => viewport } },
      ],
    });
    const f = TestBed.createComponent(ApplicationFrame);
    for (const [key, value] of Object.entries({
      title: 'ERP',
      name: 'Fixture User',
      navigationLabel: 'Navigation',
      openLabel: 'Open',
      closeLabel: 'Close',
      searchLabel: 'Search',
      homePath: '/home',
      entries: [{ id: 'home', label: 'Home', icon: 'home' }],
    }))
      f.componentRef.setInput(key, value);
    await f.whenStable();
    expect(f.componentInstance.desktop()).toBe(true);
    expect(f.componentInstance.opened()).toBe(false);
    f.componentInstance.opened.set(true);
    await f.whenStable();
    expect((f.nativeElement as HTMLElement).classList.contains('expanded')).toBe(true);
    viewport.next({ matches: false, breakpoints: {} });
    await f.whenStable();
    expect(f.componentInstance.opened()).toBe(false);
    expect((f.nativeElement as HTMLElement).querySelector('aside')).toBeNull();
    const selected = vi.fn();
    f.componentInstance.activated.subscribe(selected);
    f.componentInstance.opened.set(true);
    f.componentInstance.activate('home');
    await f.whenStable();
    expect(selected).toHaveBeenCalledExactlyOnceWith('home');
    expect(f.componentInstance.opened()).toBe(false);
  });
  it('shows the registered page title in the top bar and detaches on destroy', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideAppTheme(),
        {
          provide: BreakpointObserver,
          useValue: { observe: () => new BehaviorSubject({ matches: false, breakpoints: {} }) },
        },
      ],
    });
    const titles = TestBed.inject(WorkspacePageTitle);
    const page = titles.register();
    page.set('Tenant management');
    const f = TestBed.createComponent(ApplicationFrame);
    for (const [key, value] of Object.entries({
      title: 'ERP',
      name: 'Fixture User',
      navigationLabel: 'Navigation',
      openLabel: 'Open',
      closeLabel: 'Close',
      searchLabel: 'Search',
      homePath: '/home',
      entries: [],
    }))
      f.componentRef.setInput(key, value);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    expect(titles.displayed()).toBe(true);
    expect(root.classList.contains('has-page-title')).toBe(true);
    expect(root.querySelector('[data-testid="workspace-page-title"]')?.textContent?.trim()).toBe(
      'Tenant management',
    );
    page.release();
    await f.whenStable();
    expect(root.querySelector('[data-testid="workspace-page-title"]')).toBeNull();
    f.destroy();
    expect(titles.displayed()).toBe(false);
  });
});
