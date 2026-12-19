import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import {
  CardList,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCardTemplate,
  CollectionCell,
  CollectionColumnPipe,
  CollectionEmptyTemplate,
  CollectionRecordFeedback,
  FeedbackState,
  IdentityAvatar,
  MyDataGrid,
  RowActions,
  StatusBadge,
  type CollectionSearch,
} from '../../../../shared/ui/public-api';
import { AuthSession } from '../../../auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { hasCompanyGrant, roleGrants } from '../../../roles/policy.public-api';
import { userColumns, userRowActions } from '../../presentation/user-list-presentation';
import { UserChoices } from '../../state/user-choices';
import { UserCommandState, type UserCommand } from '../../state/user-command-state';
import { UserBranchAccessState } from '../../state/user-branch-access-state';
import { UserEditorState } from '../../state/user-editor-state';
import { UserReadState } from '../../state/user-read-state';
import { userFullName, type UserRecord } from '../../types/user';
import { branchAccessReadAllowed } from '../../types/user-branch-access';
import { branchAccessText } from '../../presentation/user-branch-access-presentation';
import { UserListCriteria } from '../user-list-criteria/user-list-criteria';

@Component({
  selector: 'erp-user-collection-view',
  imports: [
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    CollectionCell,
    CollectionColumnPipe,
    CollectionEmptyTemplate,
    FeedbackState,
    IdentityAvatar,
    MyDataGrid,
    RowActions,
    StatusBadge,
    UiTextPipe,
    UserListCriteria,
  ],
  templateUrl: './user-collection-view.html',
  styleUrl: './user-collection-view.scss',
})
export class UserCollectionView {
  private readonly auth = inject(AuthSession);
  private readonly router = inject(Router);
  readonly kind = input<'grid' | 'cards'>('grid');
  readonly toolbarVisible = input(true);
  readonly reads = inject(UserReadState);
  readonly editor = inject(UserEditorState);
  readonly commands = inject(UserCommandState);
  readonly branchAccess = inject(UserBranchAccessState);
  readonly choices = inject(UserChoices);
  readonly records = inject(CollectionRecordFeedback);
  readonly locale = inject(LocalizationRuntime);
  readonly id = (row: UserRecord) => row.id;
  readonly label = (row: UserRecord) => userFullName(row) || row.userName;
  readonly fullName = userFullName;
  readonly columns = computed(() =>
    userColumns(
      (key) => this.text(key),
      (id) => this.choices.companyName(id, this.locale.language()),
    ),
  );
  readonly search = computed<CollectionSearch>(() => ({
    value: this.reads.searchDraft(),
    maxLength: 256,
    placeholder: this.text('users.searchPlaceholder'),
  }));
  readonly actions = (row: UserRecord) =>
    userRowActions(
      row,
      {
        edit: this.editor.canEdit() && row.id !== this.auth.readIdentity()?.userId,
        permissions: this.permissionsAllowed(row),
        branchAccess: this.branchAccessAllowed(row),
        command: (command) => this.commands.allowed(command, row),
      },
      (key) => this.text(key),
      this.editor.active() || this.commands.active() || this.branchAccess.active(),
    );

  act(event: { row: UserRecord; action: string }): void {
    const source = this.reads.source();
    const row =
      source.kind === 'ready' ? source.result?.rows.find((item) => item.id === event.row.id) : null;
    if (!row) return;
    if (event.action === 'permissions' && this.permissionsAllowed(row)) {
      void this.router.navigate(['/administration/manage-user-permissions', row.id]);
    } else if (event.action === 'branchAccess' && this.branchAccessAllowed(row)) {
      this.branchAccess.open(row);
    } else if (event.action === 'view') this.editor.view(row);
    else if (event.action === 'edit') this.editor.edit(row);
    else if (['toggle', 'unlock', 'revoke', 'archive', 'restore'].includes(event.action))
      this.commands.request(event.action as UserCommand, row);
  }

  text(key: string): string {
    if (key === 'userBranchAccess.action') {
      return branchAccessText(this.locale.language(), 'action');
    }
    return this.locale.translate(
      key,
      key.startsWith('users.') || key.startsWith('userPermissions.') ? 'platform-auth' : 'core',
    );
  }

  private permissionsAllowed(row: UserRecord): boolean {
    return (
      row.lifecycleStatus === 'active' &&
      !row.isDisabled &&
      hasCompanyGrant(this.auth.readIdentity(), roleGrants.viewUserPermissions)
    );
  }

  private branchAccessAllowed(row: UserRecord): boolean {
    return (
      row.lifecycleStatus === 'active' &&
      !row.isDisabled &&
      row.id !== this.auth.readIdentity()?.userId &&
      branchAccessReadAllowed(this.auth.readIdentity())
    );
  }
}
