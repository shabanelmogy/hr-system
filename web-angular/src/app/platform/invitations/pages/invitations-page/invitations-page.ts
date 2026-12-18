import { Component, computed, inject, linkedSignal } from '@angular/core';
import {
  CollectionCell,
  CollectionColumnPipe,
  CollectionEmptyTemplate,
  ConfirmationDialog,
  createLocalCollection,
  FeedbackState,
  MyDataGrid,
  PageHeader,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearchChange,
  type GridRowAction,
} from '../../../../shared/ui/public-api';
import { AuthSession } from '../../../auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { UserChoices } from '../../../users/assignment.public-api';
import { InvitationEditor } from '../../components/invitation-editor/invitation-editor';
import { InvitationWorkspace } from '../../state/invitation-workspace';
import type { Invitation } from '../../types/invitation';

@Component({
  selector: 'erp-invitations-page',
  providers: [InvitationWorkspace, UserChoices],
  imports: [
    CollectionCell,
    CollectionColumnPipe,
    CollectionEmptyTemplate,
    ConfirmationDialog,
    FeedbackState,
    InvitationEditor,
    MyDataGrid,
    PageHeader,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './invitations-page.html',
  styleUrl: './invitations-page.scss',
})
export class InvitationsPage {
  readonly workspace = inject(InvitationWorkspace);
  readonly locale = inject(LocalizationRuntime);
  private readonly auth = inject(AuthSession);
  readonly search = linkedSignal({ source: this.auth.readIdentity, computation: () => '' });
  readonly toolbar = linkedSignal({ source: this.auth.readIdentity, computation: () => false });
  readonly pageSizes = [10, 25, 50] as const;
  readonly id = (row: Invitation) => row.id;
  readonly name = (row: Invitation) => [row.firstName, row.lastName].join(' ').trim();
  private readonly dateFormat = computed(
    () =>
      new Intl.DateTimeFormat(this.locale.language(), { dateStyle: 'medium', timeStyle: 'short' }),
  );
  readonly expires = (row: Invitation) => this.dateFormat().format(new Date(row.expiresOn));
  readonly rows = computed(() => {
    const search = this.search().trim().toLocaleLowerCase();
    const rows = this.workspace.rows();
    return search
      ? rows.filter((row) =>
          [this.name(row), row.userName, row.email].some((value) =>
            value.toLocaleLowerCase().includes(search),
          ),
        )
      : rows;
  });
  readonly collection = createLocalCollection({
    rows: this.rows,
    scopeKey: () => 'company-invitations',
    pageSizes: this.pageSizes,
    sortValues: {
      name: this.name,
      email: (row) => row.email,
      expiresOn: (row) => Date.parse(row.expiresOn),
      status: (row) => row.status,
    },
  });
  readonly source = computed(() => {
    const source = this.collection.source();
    const kind = this.workspace.read.state().kind;
    return kind === 'ready' ? source : { query: source.query, kind };
  });
  readonly columns = computed<readonly CollectionColumn<Invitation>[]>(() => [
    {
      key: 'name',
      header: this.locale.translate('invitations.name', 'platform-auth'),
      value: this.name,
      minWidth: 150,
      flex: 1,
      sortField: 'name',
    },
    {
      key: 'email',
      header: this.text('email'),
      value: (row) => row.email,
      minWidth: 175,
      flex: 2,
      sortField: 'email',
    },
    {
      key: 'expiresOn',
      header: this.locale.translate('invitations.expiresOn', 'platform-auth'),
      value: this.expires,
      width: 175,
      sortField: 'expiresOn',
    },
    {
      key: 'status',
      header: this.locale.translate('invitations.status', 'platform-auth'),
      value: (row) => this.status(row),
      width: 105,
      sortField: 'status',
    },
  ]);
  readonly actions = computed<((row: Invitation) => readonly GridRowAction[]) | null>(() => {
    const items: GridRowAction[] = [];
    if (this.workspace.allowed('resend'))
      items.push({
        id: 'resend',
        label: this.text('resendInvitation'),
        icon: 'refresh',
      });
    if (this.workspace.allowed('revoke'))
      items.push({
        id: 'revoke',
        label: this.text('revokeInvitation'),
        icon: 'close',
        tone: 'danger',
      });
    return items.length ? () => items : null;
  });

  constructor() {
    void this.locale.loadNamespace('platform-auth');
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.search.set(change.value.slice(0, 120));
  }

  status(row: Invitation): string {
    return this.text(row.status === 'expired' ? 'invitationExpired' : 'invitationPending');
  }

  text(key: string): string {
    return this.locale.translate('users.' + key, 'platform-auth');
  }
}
