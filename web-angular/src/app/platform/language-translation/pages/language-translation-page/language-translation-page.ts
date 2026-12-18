import { Component, computed, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  ActionButton,
  FeedbackState,
  OptionSelect,
  PageHeader,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { LanguageTranslationState } from '../../state/language-translation-state';
import { TranslationEditorState } from '../../state/translation-editor-state';
import { TranslationCollection } from '../../components/translation-collection/translation-collection';
import { TranslationEditor } from '../../components/translation-editor/translation-editor';
import { AuthSession } from '../../../auth/session.public-api';
import { LanguageTranslationService } from '../../services/language-translation-service';
@Component({
  selector: 'erp-language-translation-page',
  imports: [
    PageHeader,
    ActionButton,
    FeedbackState,
    OptionSelect,
    UiTextPipe,
    TranslationCollection,
    TranslationEditor,
  ],
  providers: [LanguageTranslationState, TranslationEditorState],
  templateUrl: './language-translation-page.html',
  styleUrl: './language-translation-page.scss',
})
export class LanguageTranslationPage {
  readonly embedded = input(false);
  readonly locale = inject(LocalizationRuntime);
  readonly state = inject(LanguageTranslationState);
  readonly editor = inject(TranslationEditorState);
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(LanguageTranslationService);
  readonly defaultPending = signal(false);
  readonly defaultFailed = signal(false);
  readonly canSetDefault = computed(
    () =>
      this.state.target === 'company' &&
      this.state.canRead() &&
      this.actor()?.tenantReadOnly === false &&
      this.actor()?.permissions.includes('CompanyLocalizations:SetDefault'),
  );
  readonly title = computed(() =>
    this.state.target === 'system' ? 'systemUiTexts.title' : 'companyLocalizations.title',
  );
  readonly defaultLanguages = computed(() =>
    (this.state.settings()?.languages ?? []).map((value) => ({
      value,
      label: this.locale.translate(
        value === 'ar' ? 'companyLocalizations.arabic' : 'companyLocalizations.english',
        'platform-auth',
      ),
    })),
  );
  constructor() {
    void this.locale.loadNamespace('core');
    void this.locale.loadNamespace('platform-auth');
  }

  async changeDefault(value: string): Promise<void> {
    const settings = this.state.settings();
    const actor = this.actor();
    if (
      !settings ||
      !this.canSetDefault() ||
      this.defaultPending() ||
      this.editor.active() ||
      (value !== 'ar' && value !== 'en') ||
      !settings.languages.includes(value)
    )
      return;
    this.defaultPending.set(true);
    this.defaultFailed.set(false);
    try {
      await firstValueFrom(this.service.setDefault(value, settings.revision));
    } catch {
      if (this.actor() === actor) this.defaultFailed.set(true);
    } finally {
      if (this.actor() === actor) this.state.refresh();
      this.defaultPending.set(false);
    }
  }
}
