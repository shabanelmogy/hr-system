import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  ElementRef,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  output,
  viewChild,
  type TemplateRef,
} from '@angular/core';
import { Tabs, TabsModule } from 'primeng/tabs';

export interface ContentTab {
  readonly id: string;
  readonly label: string;
}

@Component({
  imports: [NgTemplateOutlet, TabsModule],
  selector: 'erp-content-tabs',
  styleUrl: './content-tabs.scss',
  templateUrl: './content-tabs.html',
  host: { '[class.fill]': 'fill()' },
})
export class ContentTabs {
  readonly fill = input(false, { transform: booleanAttribute });
  readonly contentPadding = input<'comfortable' | 'compact' | 'none'>('comfortable');
  readonly fillRoot = {
    root: { style: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: '0' } },
  };
  readonly fillPanels = {
    root: { style: { flex: '1', minHeight: '0', overflow: 'hidden', padding: '0' } },
  };
  readonly fillPanel = { root: { style: { height: '100%', minHeight: '0' } } };
  readonly tabs = input.required<readonly ContentTab[]>();
  readonly content = input.required<TemplateRef<{ $implicit: string }>>();
  readonly selected = model('');
  readonly commitMode = input<'immediate' | 'external'>('immediate');
  readonly selectionRequested = output<string>();
  private readonly widget = viewChild(Tabs);
  private readonly destroy = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Preserve mounted forms and controls while another panel is selected. */
  readonly keepAlive = input(false, { transform: booleanAttribute });
  // A tab-owned border follows RTL, translated labels and late font loading
  // without depending on PrimeNG's cached physical ink-bar measurements.
  readonly tokens = {
    activeBar: { height: '0px' },
    tab: { borderWidth: '0 0 2px 0', activeBorderColor: '{primary.color}' },
  };
  readonly active = computed(
    () => this.tabs().find((tab) => tab.id === this.selected())?.id ?? this.tabs()[0]?.id ?? '',
  );
  constructor() {
    // Keep the committed tab fully inside an overflowing tab strip. Browser focus
    // scrolling and late layout changes (fonts, a heading moving to the top bar) can
    // leave it a few pixels clipped, notably in RTL narrow layouts. Physical scrollLeft
    // deltas work in both directions without moving ancestors. Follow-up corrections
    // are limited to a short window so a user can still scroll the strip freely.
    afterRenderEffect((onCleanup) => {
      this.active();
      const tab = this.host.nativeElement.querySelector<HTMLElement>(
        '[role="tab"][aria-selected="true"]',
      );
      const strip = tab?.closest<HTMLElement>('.p-tablist-content');
      if (!tab || !strip) return;
      const settleUntil = performance.now() + 800;
      const reveal = () => {
        if (strip.scrollWidth <= strip.clientWidth + 1) return;
        const item = tab.getBoundingClientRect();
        const view = strip.getBoundingClientRect();
        const delta =
          item.left < view.left
            ? item.left - view.left
            : item.right > view.right
              ? item.right - view.right
              : 0;
        // The strip scrolls smoothly by default; settle immediately for a stable layout.
        if (Math.abs(delta) > 0.5) strip.scrollBy({ left: delta, behavior: 'instant' });
      };
      const settle = () => {
        if (performance.now() <= settleUntil) reveal();
      };
      reveal();
      strip.addEventListener('scrollend', settle);
      const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(settle);
      resize?.observe(strip);
      const timer = setTimeout(settle, 400);
      onCleanup(() => {
        clearTimeout(timer);
        strip.removeEventListener('scrollend', settle);
        resize?.disconnect();
      });
    });
  }
  select(value: string | number | undefined): void {
    if (
      typeof value !== 'string' ||
      value === this.active() ||
      !this.tabs().some((tab) => tab.id === value)
    )
      return;
    if (this.commitMode() === 'immediate') {
      this.selected.set(value);
      return;
    }
    this.selectionRequested.emit(value);
    // PrimeNG writes its model before emitting the request. Restore the committed
    // value while an asynchronous owner decision is pending, including rejection.
    queueMicrotask(() => {
      if (!this.destroy.destroyed) this.widget()?.value.set(this.active());
    });
  }
}
