import { Component, input, output } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';
import { UiTextPipe } from '../../../localization/public-api';
import { ActionButton } from '../../buttons/public-api';
import { FormContainer } from '../../forms/form-container/form-container';
import { ReferenceField } from '../../forms/fields/reference-field/reference-field';
import type { ReferenceId, ReferenceSource } from '../../forms/fields/reference.types';
import { AppIcon } from '../../icons/app-icon/app-icon';

@Component({
  selector: 'erp-report-criteria',
  imports: [ActionButton, AppIcon, FormContainer, ReferenceField, UiTextPipe],
  templateUrl: './report-criteria.html',
})
export class ReportCriteria {
  readonly form = input.required<FieldTree<unknown>>();
  readonly selectedId = input.required<ReferenceId | null>();
  readonly source = input.required<ReferenceSource>();
  readonly pending = input(false);
  readonly conflict = input(false);
  readonly showSearch = input(true);
  readonly reportChange = output<ReferenceId | null>();
  readonly resetRequested = output<void>();
}
