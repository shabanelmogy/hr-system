import { Component } from '@angular/core';
import {
  LanguageTranslationPage,
  TRANSLATION_TARGET,
} from '../../../language-translation/public-api';

@Component({
  selector: 'erp-company-ui-texts-settings',
  imports: [LanguageTranslationPage],
  providers: [{ provide: TRANSLATION_TARGET, useValue: 'company' }],
  templateUrl: './company-ui-texts-settings.html',
})
export class CompanyUiTextsSettings {}
