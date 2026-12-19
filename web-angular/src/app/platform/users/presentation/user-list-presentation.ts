import type { CollectionColumn, GridRowAction } from '../../../shared/ui/public-api';
import { userFullName, type UserRecord } from '../types/user';
import type { UserCommand } from '../state/user-command-state';

export type UserRowAction = 'view' | 'edit' | UserCommand;

export function userColumns(
  text: (key: string) => string,
  company: (id: number | null) => string,
): readonly CollectionColumn<UserRecord>[] {
  return [
    {
      key: 'name',
      header: text('users.firstName'),
      value: (row) => userFullName(row),
      sortField: 'name',
      minWidth: 170,
      flex: 1.3,
    },
    {
      key: 'userName',
      header: text('users.userName'),
      value: (row) => row.userName,
      sortField: 'userName',
      minWidth: 140,
      flex: 1,
    },
    {
      key: 'email',
      header: text('users.email'),
      value: (row) => row.email,
      sortField: 'email',
      minWidth: 190,
      flex: 1.3,
    },
    {
      key: 'roles',
      header: text('users.roles'),
      value: (row) => row.roles.join(', '),
      minWidth: 150,
      flex: 1,
    },
    {
      key: 'companies',
      header: text('users.companies'),
      value: (row) =>
        (company(row.defaultCompanyId) || text('users.noDefaultCompany')) +
        (row.companyIds.length > 1 ? ' +' + (row.companyIds.length - 1) : ''),
      minWidth: 150,
      flex: 1,
    },
    {
      key: 'isDisabled',
      header: text('users.disabledStatus'),
      value: (row) => text(row.isDisabled ? 'common.inactive' : 'common.active'),
      minWidth: 110,
      align: 'center',
      flex: 0.8,
    },
    {
      key: 'isLocked',
      header: text('users.locked'),
      value: (row) => (row.isLocked ? text('users.locked') : ''),
      minWidth: 110,
      align: 'center',
      flex: 0.8,
    },
    {
      key: 'lifecycleStatus',
      header: text('users.lifecycleStatus'),
      value: (row) =>
        text(row.lifecycleStatus === 'archived' ? 'users.archivedStatus' : 'users.activeStatus'),
      minWidth: 110,
      align: 'center',
      flex: 0.8,
    },
  ];
}

export interface UserActionGrants {
  readonly permissions?: boolean;
  readonly branchAccess?: boolean;
  readonly edit: boolean;
  readonly command: (command: UserCommand) => boolean;
}

/** web-next order: view; restore for archived rows; otherwise archive, edit, status, unlock, sessions. */
export function userRowActions(
  row: UserRecord,
  grants: UserActionGrants,
  text: (key: string) => string,
  disabled: boolean,
): readonly GridRowAction[] {
  const actions: GridRowAction[] = [
    { id: 'view', label: text('actions.view'), icon: 'view', disabled },
  ];
  const add = (action: GridRowAction) => actions.push({ ...action, disabled });
  if (row.lifecycleStatus === 'archived') {
    if (grants.command('restore'))
      add({ id: 'restore', label: text('actions.restore'), icon: 'restore', tone: 'success' });
    return actions;
  }
  if (grants.edit) add({ id: 'edit', label: text('actions.edit'), icon: 'edit' });
  if (grants.permissions)
    add({ id: 'permissions', label: text('userPermissions.title'), icon: 'admin' });
  if (grants.branchAccess)
    add({ id: 'branchAccess', label: text('userBranchAccess.action'), icon: 'building' });
  if (grants.command('toggle'))
    add(
      row.isDisabled
        ? { id: 'toggle', label: text('actions.enable'), icon: 'check', tone: 'success' }
        : { id: 'toggle', label: text('actions.disable'), icon: 'lock', tone: 'warning' },
    );
  if (grants.command('unlock'))
    add({ id: 'unlock', label: text('actions.unlock'), icon: 'login', tone: 'success' });
  if (grants.command('revoke'))
    add({ id: 'revoke', label: text('users.revokeSessions'), icon: 'logout', tone: 'danger' });
  if (grants.command('archive'))
    add({ id: 'archive', label: text('actions.archive'), icon: 'archive', tone: 'warning' });
  return actions;
}
