import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { UI_LOCALIZATION, type UiLocalization } from '../../../localization/public-api';
import {
  SplitTreeDetailTemplate,
  SplitTreeEmptyDetailTemplate,
} from '../split-tree-view.templates';
import type { SplitTreeItemAccessors } from '../split-tree-view.types';
import { SplitTreeView } from './split-tree-view';

interface NodeItem {
  readonly id: number;
  readonly parentId: number | null;
  readonly code: string;
  readonly name: string;
  readonly secondaryName?: string;
  readonly isDeleted?: boolean;
}

const mockLocalization: UiLocalization = {
  language: signal('en'),
  direction: signal('ltr'),
  translate: (key, _ns, options) => {
    if (key === 'treeView.itemCount') {
      const count = (options as { count?: number } | undefined)?.count ?? 0;
      return `${count} items`;
    }
    return key;
  },
};

@Component({
  imports: [SplitTreeView, SplitTreeDetailTemplate, SplitTreeEmptyDetailTemplate],
  templateUrl: './split-tree-view.spec.host.html',
})
class SplitTreeTestHost {
  readonly items = signal<readonly NodeItem[]>([
    { id: 1, parentId: null, code: '1', name: 'Assets', secondaryName: 'الأصول' },
    { id: 2, parentId: 1, code: '11', name: 'Cash', secondaryName: 'النقدية' },
    { id: 3, parentId: null, code: '2', name: 'Liabilities' },
  ]);
  readonly selectedId = signal<number | null>(null);
  readonly added: number[] = [];
  readonly moved: number[] = [];
  readonly edited: number[] = [];
  readonly accessors: SplitTreeItemAccessors<NodeItem> = {
    getId: (item) => item.id,
    getParentId: (item) => item.parentId,
    getCode: (item) => item.code,
    getName: (item) => item.name,
    getSecondaryName: (item) => item.secondaryName,
    getIsDeleted: (item) => item.isDeleted ?? false,
  };
}

describe('SplitTreeView', () => {
  beforeEach(async () => {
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
    await TestBed.configureTestingModule({
      imports: [SplitTreeTestHost],
      providers: [{ provide: UI_LOCALIZATION, useValue: mockLocalization }],
    }).compileComponents();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders expanded hierarchy and empty detail overview by default', () => {
    const fixture = TestBed.createComponent(SplitTreeTestHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const rows = el.querySelectorAll('[role="treeitem"]');
    expect(rows.length).toBe(3);
    expect(el.querySelector('[data-testid="empty-detail"]')?.textContent).toContain(
      'Empty overview',
    );
    expect(el.textContent).toContain('3 items');
  });

  it('selects a node and passes trail and depth to the detail panel', () => {
    const fixture = TestBed.createComponent(SplitTreeTestHost);
    fixture.detectChanges();
    const cashRow = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-tree-node-id="2"]',
    );
    cashRow?.click();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="detail-code"]')?.textContent).toBe('11');
    expect(el.querySelector('[data-testid="detail-depth"]')?.textContent).toBe('2');
    expect(el.querySelector('[data-testid="detail-trail"]')?.textContent).toBe('2');
  });

  it('collapses and expands all nodes and toggles the detail panel', () => {
    const fixture = TestBed.createComponent(SplitTreeTestHost);
    fixture.detectChanges();
    const cmp = fixture.debugElement.query(By.directive(SplitTreeView))
      .componentInstance as SplitTreeView<NodeItem>;

    cmp.collapseAll();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[role="treeitem"]').length,
    ).toBe(2);

    cmp.expandAll();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[role="treeitem"]').length,
    ).toBe(3);

    cmp.toggleDetailPanel();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.detail-pane')).toBeNull();
  });

  it('filters and reveals ancestors when searching', () => {
    const fixture = TestBed.createComponent(SplitTreeTestHost);
    fixture.detectChanges();
    const cmp = fixture.debugElement.query(By.directive(SplitTreeView))
      .componentInstance as SplitTreeView<NodeItem>;

    cmp.collapseAll();
    cmp.searchQuery.set('cash');
    fixture.detectChanges();

    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('[role="treeitem"]');
    expect(rows.length).toBe(2);
    expect(rows[1]?.classList.contains('matching')).toBe(true);
  });

  it('emits quick actions without throwing', () => {
    const fixture = TestBed.createComponent(SplitTreeTestHost);
    fixture.detectChanges();
    const host = fixture.componentInstance;
    const cashRow = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-tree-node-id="2"]',
    );
    const buttons = cashRow?.querySelectorAll<HTMLButtonElement>('.node-actions button') ?? [];
    expect(buttons.length).toBe(3);
    buttons[0]?.click();
    buttons[1]?.click();
    buttons[2]?.click();
    fixture.detectChanges();
    expect(host.added).toEqual([2]);
    expect(host.moved).toEqual([2]);
    expect(host.edited).toEqual([2]);
  });

  it('supports keyboard selection and arrow expansion', () => {
    const fixture = TestBed.createComponent(SplitTreeTestHost);
    fixture.detectChanges();
    const cmp = fixture.debugElement.query(By.directive(SplitTreeView))
      .componentInstance as SplitTreeView<NodeItem>;
    const host = fixture.componentInstance;

    const rootRow = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-tree-node-id="1"]',
    );
    rootRow?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(cmp.rows().length).toBe(2);

    rootRow?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(cmp.rows().length).toBe(3);

    rootRow?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    expect(host.selectedId()).toBe(1);
  });
});
