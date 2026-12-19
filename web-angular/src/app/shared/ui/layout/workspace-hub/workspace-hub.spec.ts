import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideAppTheme } from '../../../../../theme/public-api';
import { WorkspaceHub, type WorkspaceHubItem, type WorkspaceHubSection } from './workspace-hub';

describe('WorkspaceHub', () => {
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
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener(): void {
        /* stub */
      },
      removeEventListener(): void {
        /* stub */
      },
      addListener(): void {
        /* stub */
      },
      removeListener(): void {
        /* stub */
      },
      dispatchEvent: () => false,
      onchange: null,
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders grouped sections with horizontal operational cards and router links', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceHub],
      providers: [provideAppTheme(), provideRouter([])],
    }).compileComponents();

    const sections: readonly WorkspaceHubSection[] = [
      {
        id: 'foundation',
        title: 'Foundation & Governance',
        description: 'Core accounting setup',
        items: [
          {
            id: 'settings',
            label: 'Company Accounting Settings',
            description: 'Functional currency and book',
            href: '/finance/ledger-setup/company-settings',
            icon: 'settings',
            accent: '#0f766e',
            badge: 'Step 1',
          },
        ],
      },
      {
        id: 'empty-section',
        title: 'Hidden Section',
        items: [],
      },
    ];

    const fixture = TestBed.createComponent(WorkspaceHub);
    fixture.componentRef.setInput('title', 'Ledger Setup');
    fixture.componentRef.setInput('subtitle', 'Manage accounting configuration');
    fixture.componentRef.setInput('backLabel', 'Back');
    fixture.componentRef.setInput('sections', sections);
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.hub-section')).toHaveLength(1);
    expect(root.textContent).toContain('Foundation & Governance');
    expect(root.textContent).not.toContain('Hidden Section');
    expect(root.textContent).toContain('Step 1');
    const link = root.querySelector<HTMLAnchorElement>('a.hub-card');
    expect(link?.getAttribute('href')).toBe('/finance/ledger-setup/company-settings');
    expect(fixture.componentInstance.totalItems()).toBe(1);

    const backSpy = vi.fn();
    fixture.componentInstance.backRequested.subscribe(backSpy);
    root.querySelector<HTMLButtonElement>('erp-back-button button')?.click();
    expect(backSpy).toHaveBeenCalledOnce();
  });

  it('falls back to flat items and renders empty state when none are provided', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceHub],
      providers: [provideAppTheme(), provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(WorkspaceHub);
    fixture.componentRef.setInput('title', 'Accounting');
    fixture.componentRef.setInput('emptyTitle', 'No items available');
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('erp-feedback-state')).not.toBeNull();
    expect(root.textContent).toContain('No items available');

    const flat: readonly WorkspaceHubItem[] = [
      {
        id: 'ledger',
        label: 'Ledger Setup',
        href: '/finance/ledger-setup',
        icon: 'paid',
        accent: '#0f766e',
        eyebrow: 'ledger setup',
      },
    ];
    fixture.componentRef.setInput('items', flat);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelectorAll('a.hub-card')).toHaveLength(1);
    expect(root.textContent).toContain('Ledger Setup');
  });
});
