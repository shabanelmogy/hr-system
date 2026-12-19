import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FeedbackState } from '../../feedback/feedback-state/feedback-state';
import { StatusBadge } from '../../feedback/status-badge/status-badge';
import { AppIcon, type AppIconName } from '../../icons/app-icon/app-icon';
import { PageHeader } from '../page-header/page-header';
import { ScrollViewport } from '../scroll-viewport/scroll-viewport';
import type { WorkspaceHubItem, WorkspaceHubSection } from './workspace-hub.types';

export type { WorkspaceHubItem, WorkspaceHubSection } from './workspace-hub.types';

@Component({
  selector: 'erp-workspace-hub',
  imports: [AppIcon, FeedbackState, PageHeader, RouterLink, ScrollViewport, StatusBadge],
  templateUrl: './workspace-hub.html',
  styleUrl: './workspace-hub.scss',
})
export class WorkspaceHub {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly icon = input<AppIconName>('apps');
  readonly badge = input('');
  readonly backLabel = input('');
  readonly sections = input<readonly WorkspaceHubSection[]>([]);
  readonly items = input<readonly WorkspaceHubItem[]>([]);
  readonly emptyTitle = input('');
  readonly backRequested = output<void>();

  readonly resolvedSections = computed<readonly WorkspaceHubSection[]>(() => {
    const provided = this.sections().filter((section) => section.items.length > 0);
    if (provided.length > 0) return provided;
    const flat = this.items();
    return flat.length > 0 ? [{ id: 'default', title: '', items: flat }] : [];
  });

  readonly totalItems = computed(() =>
    this.resolvedSections().reduce((sum, section) => sum + section.items.length, 0),
  );
}
