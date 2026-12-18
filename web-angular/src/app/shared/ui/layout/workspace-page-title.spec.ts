import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { provideAppTheme } from '../../../../theme/public-api';
import { PageHeader } from './page-header/page-header';
import { WorkspacePageTitle } from './workspace-page-title';

describe('Workspace page title', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('follows the most recent live registration and reports attached frames', () => {
    const service = TestBed.inject(WorkspacePageTitle);
    const page = service.register();
    page.set('Countries');
    const nested = service.register();
    nested.set('Edit country');
    expect(service.title()).toBe('Edit country');
    expect(page.current()).toBe(false);
    nested.release();
    expect(service.title()).toBe('Countries');
    expect(page.current()).toBe(true);
    expect(service.displayed()).toBe(false);
    const detach = service.attachFrame();
    expect(service.displayed()).toBe(true);
    detach();
    detach();
    expect(service.displayed()).toBe(false);
    page.release();
    expect(service.title()).toBe('');
  });

  it('hides the inline heading only while a compact top bar shows it', async () => {
    const viewport = new BehaviorSubject<BreakpointState>({
      matches: true,
      breakpoints: { '(max-width:599px)': true },
    });
    TestBed.configureTestingModule({
      providers: [
        provideAppTheme(),
        { provide: BreakpointObserver, useValue: { observe: () => viewport } },
      ],
    });
    const service = TestBed.inject(WorkspacePageTitle);
    const fixture = TestBed.createComponent(PageHeader);
    fixture.componentRef.setInput('title', 'Countries');
    await fixture.whenStable();
    const heading = (fixture.nativeElement as HTMLElement).querySelector('h1')!;
    expect(service.title()).toBe('Countries');
    expect(heading.classList.contains('topbar-title-source')).toBe(false);

    const detach = service.attachFrame();
    await fixture.whenStable();
    expect(heading.classList.contains('topbar-title-source')).toBe(true);
    expect(heading.textContent).toContain('Countries');

    viewport.next({ matches: false, breakpoints: { '(max-width:599px)': false } });
    await fixture.whenStable();
    expect(heading.classList.contains('topbar-title-source')).toBe(false);

    detach();
    fixture.destroy();
    expect(service.title()).toBe('');
  });
});
