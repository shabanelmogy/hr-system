import { computed, Injectable, signal } from '@angular/core';

/** Handle a page header uses to publish its title to the workspace top bar. */
export interface WorkspacePageTitleRegistration {
  readonly current: () => boolean;
  set(title: string): void;
  release(): void;
}

interface TitleEntry {
  readonly id: symbol;
  readonly title: string;
}

/**
 * Current page title for the compact workspace top bar. The most recently registered page
 * header owns the title; the application frame reports whether a top bar is showing it.
 */
@Injectable({ providedIn: 'root' })
export class WorkspacePageTitle {
  private readonly entries = signal<readonly TitleEntry[]>([]);
  private readonly frames = signal(0);
  readonly title = computed(() => this.entries().at(-1)?.title.trim() ?? '');
  readonly displayed = computed(() => this.frames() > 0);

  register(): WorkspacePageTitleRegistration {
    const id = Symbol('page-title');
    this.entries.update((entries) => [...entries, { id, title: '' }]);
    return {
      current: () => this.entries().at(-1)?.id === id,
      set: (title) =>
        this.entries.update((entries) =>
          entries.map((entry) => (entry.id === id ? { id, title } : entry)),
        ),
      release: () => this.entries.update((entries) => entries.filter((entry) => entry.id !== id)),
    };
  }

  attachFrame(): () => void {
    this.frames.update((count) => count + 1);
    let attached = true;
    return () => {
      if (!attached) return;
      attached = false;
      this.frames.update((count) => Math.max(0, count - 1));
    };
  }
}
