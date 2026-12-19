import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { createViewPreference, UnsavedChanges } from '../../../../shared/data/public-api';
import {
  CollectionRecordFeedback,
  FeedbackState,
  PageHeader,
  type PageViewOption,
} from '../../../../shared/ui/public-api';
import { AuthSession } from '../../../auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { UserBranchAccessDialog } from '../../components/user-branch-access-dialog/user-branch-access-dialog';
import { UserCollectionView } from '../../components/user-collection-view/user-collection-view';
import { UserCommandDialogs } from '../../components/user-command-dialogs/user-command-dialogs';
import { UserEditor } from '../../components/user-editor/user-editor';
import { UserBranchAccessState } from '../../state/user-branch-access-state';
import { UserChoices } from '../../state/user-choices';
import { UserCommandState } from '../../state/user-command-state';
import { UserEditorState } from '../../state/user-editor-state';
import { UserReadState } from '../../state/user-read-state';
import { usersReadAllowed } from '../../types/user';

type UserView = 'grid' | 'cards';

/** Company user administration (web-next `/administration/users`). */
@Component({
  selector: 'erp-users-page',
  providers: [
    UserReadState,
    UserChoices,
    UserEditorState,
    UserCommandState,
    UserBranchAccessState,
    CollectionRecordFeedback,
  ],
  imports: [
    FeedbackState,
    PageHeader,
    UiTextPipe,
    UserBranchAccessDialog,
    UserCollectionView,
    UserCommandDialogs,
    UserEditor,
  ],
  templateUrl: './users-page.html',
  styleUrl: './users-page.scss',
})
export class UsersPage {
  private readonly auth = inject(AuthSession);
  readonly reads = inject(UserReadState);
  readonly choices = inject(UserChoices);
  readonly editor = inject(UserEditorState);
  readonly commands = inject(UserCommandState);
  readonly branchAccess = inject(UserBranchAccessState);
  readonly locale = inject(LocalizationRuntime);
  private readonly drafts = inject(UnsavedChanges);
  private readonly preference = createViewPreference<UserView>({
    storageKey: 'erp-angular:views:users-view-layout',
    defaultValue: 'grid',
    allowedValues: () => this.views().map((view) => view.id),
    canSynchronize: () =>
      !this.editor.active() &&
      !this.commands.active() &&
      !this.branchAccess.active() &&
      !this.drafts.busy() &&
      !this.drafts.dirty(),
  });
  readonly view = this.preference.value;
  readonly toolbar = signal(true);
  readonly views = computed<readonly PageViewOption<UserView>[]>(() => [
    { id: 'grid', label: this.locale.translate('views.grid'), icon: 'grid' },
    { id: 'cards', label: this.locale.translate('views.cards'), icon: 'cards' },
  ]);

  constructor() {
    void this.locale.loadNamespace('core');
    void this.locale.loadNamespace('platform-auth');
    this.commands.changed.pipe(takeUntilDestroyed()).subscribe(() => this.reads.refresh());
    // Company names in the list come from the same choices the form uses.
    effect(() => {
      if (usersReadAllowed(this.auth.readIdentity())) this.choices.load();
    });
  }

  choose(value: string): void {
    if (
      (value === 'grid' || value === 'cards') &&
      !this.editor.active() &&
      !this.commands.active() &&
      !this.branchAccess.active()
    )
      this.preference.choose(value);
  }

  create(): void {
    if (!this.commands.active() && !this.branchAccess.active()) this.editor.create();
  }

  refresh(): void {
    this.reads.refresh();
  }

  text(key: string): string {
    return this.locale.translate('users.' + key, 'platform-auth');
  }
}
