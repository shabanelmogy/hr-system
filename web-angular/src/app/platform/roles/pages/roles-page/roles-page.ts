import { Component, computed, inject, linkedSignal } from '@angular/core';
import { Router } from '@angular/router';
import {
  CollectionCell,
  CollectionColumnPipe,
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
import { RoleEditor } from '../../components/role-editor/role-editor';
import { RolesWorkspace } from '../../state/roles-workspace';
import { hasCompanyGrant, roleGrants, type Role } from '../../types/role';

@Component({
  selector: 'erp-roles-page',
  providers: [RolesWorkspace],
  imports: [
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    FeedbackState,
    MyDataGrid,
    PageHeader,
    RoleEditor,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './roles-page.html',
  styleUrl: './roles-page.scss',
})
export class RolesPage {
  readonly workspace = inject(RolesWorkspace);
  readonly locale = inject(LocalizationRuntime);
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly router = inject(Router);
  readonly toolbar = linkedSignal({ source: this.actor, computation: () => false });
  readonly search = linkedSignal({ source: this.actor, computation: () => '' });
  readonly pageSizes = [10, 25, 50] as const;
  readonly rows = computed(() =>
    this.workspace
      .rows()
      .filter((row) =>
        row.name.toLocaleLowerCase().includes(this.search().trim().toLocaleLowerCase()),
      ),
  );
  readonly id = (row: Role) => row.id;
  readonly name = (row: Role) => row.name;
  readonly collection = createLocalCollection({
    rows: this.rows,
    scopeKey: () => 'company-roles',
    pageSizes: this.pageSizes,
    sortValues: { name: this.name, status: (row) => Number(row.isDeleted) },
  });
  readonly source = computed(() => {
    const source = this.collection.source();
    const kind = this.workspace.read.state().kind;
    return kind === 'ready' ? source : { kind, query: source.query };
  });
  readonly columns = computed<readonly CollectionColumn<Role>[]>(() => [
    {
      key: 'name',
      header: this.text('name'),
      value: this.name,
      sortField: 'name',
      minWidth: 180,
      flex: 1,
    },
    {
      key: 'status',
      header: this.text('status'),
      value: (row) => this.status(row),
      sortField: 'status',
      width: 125,
    },
  ]);
  readonly toggleEntry = computed(() => {
    const entry = this.workspace.active();
    return entry?.action === 'toggle' ? entry : null;
  });
  readonly actions = (row: Role): readonly GridRowAction[] => {
    const result: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.workspace.allowed('edit', row))
      result.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    if (this.permissionsAllowed(row))
      result.push({
        id: 'permissions',
        label: this.text(
          row.isSystem || !hasCompanyGrant(this.actor(), roleGrants.editPermissions, true)
            ? 'viewPermissions'
            : 'managePermissions',
        ),
        icon: 'admin',
      });
    if (this.workspace.allowed('toggle', row))
      result.push({
        id: 'toggle',
        label: this.locale.translate(this.toggleLabel(row)),
        icon: row.isDeleted ? 'restore' : 'archive',
        tone: row.isDeleted ? 'success' : 'danger',
      });
    return result;
  };

  constructor() {
    void this.locale.loadNamespace('platform-auth');
  }

  act(row: Role, action: string): void {
    if (action === 'permissions' && this.permissionsAllowed(row)) {
      void this.router.navigate(['/administration/manage-role-permissions', row.id]);
    } else if (action === 'view' || action === 'edit' || action === 'toggle') {
      this.workspace.open(action, row.id);
    }
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.search.set(change.value.slice(0, 100));
  }

  toggleLabel(row: Role): string {
    return row.isDeleted ? 'actions.restore' : 'actions.archive';
  }
  status(row: Role): string {
    return this.locale.translate(row.isDeleted ? 'treeView.archived' : 'common.active');
  }
  text(key: string): string {
    return this.locale.translate('roles.' + key, 'platform-auth');
  }

  private permissionsAllowed(row: Role): boolean {
    return !row.isDeleted && hasCompanyGrant(this.actor(), roleGrants.viewPermissions);
  }
}
