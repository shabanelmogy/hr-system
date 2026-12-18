import { Component, computed, inject } from '@angular/core';
import {
  ActionButton,
  AppIcon,
  OptionSelect,
  SortDirectionButton,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { UserReadState } from '../../state/user-read-state';
import { userSortColumns } from '../../types/user';

/** Sort, lifecycle (include archived) and reset controls for the user list. */
@Component({
  selector: 'erp-user-list-criteria',
  imports: [ActionButton, AppIcon, OptionSelect, SortDirectionButton, UiTextPipe],
  templateUrl: './user-list-criteria.html',
  styleUrl: './user-list-criteria.scss',
})
export class UserListCriteria {
  readonly reads = inject(UserReadState);
  readonly locale = inject(LocalizationRuntime);
  readonly sorts = computed(() =>
    userSortColumns.map((value) => ({
      value,
      label: this.text(value === 'name' ? 'firstName' : value),
    })),
  );
  readonly lifecycles = computed(() => [
    { value: 'active', label: this.text('activeStatus') },
    { value: 'all', label: this.text('includeArchived') },
  ]);
  choose(value: string): void {
    if (userSortColumns.some((column) => column === value))
      this.reads.changeSort({ field: value, direction: this.reads.sort()?.direction ?? 'asc' });
  }
  lifecycle(value: string): void {
    this.reads.changeIncludeArchived(value === 'all');
  }
  text(key: string): string {
    return this.locale.translate('users.' + key, 'platform-auth');
  }
}
