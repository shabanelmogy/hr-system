import { Component, computed, inject, linkedSignal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  PageHeader,
  AppearancePreferences,
  ContentTabs,
  type ContentTab,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime } from '../../../localization/public-api';
import { ThemeService } from '../../../../../theme/public-api';
import { ErrorLogSettingsPage } from '../../../system-error-logs/public-api';
import { UiTextPipe } from '../../../localization/public-api';
import { AuthSession } from '../../../auth/session.public-api';
import { errorLogSettingsAllowed } from '../../../system-error-logs/policy.public-api';
import { UnsavedChanges } from '../../../../shared/data/public-api';
import { CompanyUiTextsSettings } from '../../components/company-ui-texts-settings/company-ui-texts-settings';
import { CompanyGeographySettings } from '../../components/company-geography-settings/company-geography-settings';
import { OfflinePolicySettings } from '../../components/offline-policy-settings/offline-policy-settings';
import { LocalizationMessages } from '../../components/localization-messages/localization-messages';
import { companySettingAllowed } from '../../settings-access';

@Component({
  selector: 'erp-settings-page',
  imports: [
    PageHeader,
    AppearancePreferences,
    ContentTabs,
    ErrorLogSettingsPage,
    UiTextPipe,
    CompanyUiTextsSettings,
    CompanyGeographySettings,
    OfflinePolicySettings,
    LocalizationMessages,
  ],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
  readonly locale = inject(LocalizationRuntime);
  readonly theme = inject(ThemeService);
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly drafts = inject(UnsavedChanges);
  private readonly requestedTab = inject(ActivatedRoute).snapshot.queryParamMap.get('tab');
  readonly tabs = computed<readonly ContentTab[]>(() => {
    const actor = this.actor();
    const entries = [
      { id: 'appearance', label: this.locale.translate('settingsWorkspace.tabs.appearance') },
    ];
    if (errorLogSettingsAllowed(actor))
      entries.unshift({ id: 'system', label: this.locale.translate('menu.errorLogSettings') });
    for (const entry of [
      {
        id: 'company-localizations',
        label: 'menu.companyLocalizations',
        grant: 'CompanyLocalizations:View',
      },
      {
        id: 'offline-operations',
        label: 'menu.offlineOperations',
        grant: 'OfflineOperations:View',
      },
      {
        id: 'company-geography',
        label: 'menu.companyGeographicScope',
        grant: 'CompanyGeographicScope:View',
      },
      {
        id: 'localization-messages',
        label: 'menu.localizationMessages',
        grant: 'Localizations:View',
      },
    ])
      if (companySettingAllowed(actor, entry.grant))
        entries.push({ id: entry.id, label: this.locale.translate(entry.label) });
    return entries;
  });
  readonly selected = linkedSignal<readonly ContentTab[], string>({
    source: this.tabs,
    computation: (tabs, previous) => {
      const selected =
        previous?.value ?? (this.requestedTab === 'error-logs' ? 'system' : this.requestedTab);
      return tabs.find((tab) => tab.id === selected)?.id ?? tabs[0]?.id ?? 'appearance';
    },
  });
  readonly appearanceLanguage = computed(() => this.locale.language());
  constructor() {
    void this.locale.loadNamespace('core');
  }

  async choose(id: string): Promise<void> {
    const actor = this.actor();
    if (id === this.selected() || !this.tabs().some((tab) => tab.id === id)) return;
    if (
      (await this.drafts.request('settings:' + id)) &&
      this.actor() === actor &&
      this.tabs().some((tab) => tab.id === id)
    )
      this.selected.set(id);
  }
}
