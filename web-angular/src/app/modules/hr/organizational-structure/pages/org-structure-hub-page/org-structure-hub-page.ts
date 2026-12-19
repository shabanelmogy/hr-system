import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { contrastRatio } from '@app/tokens';
import {
  LauncherGrid,
  PageHeader,
  type AppIconName,
  type LauncherItem,
} from '../../../../../shared/ui/public-api';
import { ThemeService } from '../../../../../../theme/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { orgResources, type OrgResource } from '../../types/org-structure';

const resourceIcons: Record<OrgResource, AppIconName> = {
  departments: 'building',
  divisions: 'category',
  'job-levels': 'assessment',
  'job-titles': 'badge',
  'job-descriptions': 'dataset',
  positions: 'team',
};

@Component({
  selector: 'erp-org-structure-hub-page',
  imports: [LauncherGrid, PageHeader, UiTextPipe],
  templateUrl: './org-structure-hub-page.html',
  styleUrl: './org-structure-hub-page.scss',
})
export class OrgStructureHubPage {
  private readonly router = inject(Router);
  private readonly locale = inject(LocalizationRuntime);
  private readonly theme = inject(ThemeService);

  readonly items = computed<readonly LauncherItem[]>(() => {
    const accent = this.theme.theme().modules.hr;
    const contrast =
      contrastRatio(accent, '#FFFFFF') >= contrastRatio(accent, '#000000') ? '#FFFFFF' : '#000000';
    return orgResources.map((resource) => ({
      id: resource,
      label: this.locale.translate(
        'organizationalStructure.resources.' + resource,
        'hr-org-structure',
      ),
      href: '/basic-data/organizational-structure/' + resource,
      icon: resourceIcons[resource],
      accent,
      contrast,
      eyebrow: resource.replaceAll('-', ' '),
    }));
  });

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-org-structure'),
    ]);
  }

  back(): void {
    void this.router.navigateByUrl('/apps/hr');
  }
}
