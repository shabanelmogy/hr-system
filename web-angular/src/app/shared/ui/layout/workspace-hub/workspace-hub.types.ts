import type { AppIconName } from '../../icons/app-icon/app-icon';

export interface WorkspaceHubItem {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly href: string;
  readonly icon: AppIconName;
  readonly accent: string;
  readonly badge?: string;
  readonly eyebrow?: string;
}

export interface WorkspaceHubSection {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly items: readonly WorkspaceHubItem[];
}
