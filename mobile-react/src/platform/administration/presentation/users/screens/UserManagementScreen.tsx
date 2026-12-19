import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ApiError } from '@/src/core/api';
import {
  useAssignableCompanies,
  useChangeManagedUserLifecycle,
  useCreateManagedUser,
  useManagedUsers,
  useRevokeManagedUserSessions,
  useRoleOptions,
  useSaveManagedUser,
  useToggleManagedUser,
  useUnlockManagedUser,
  useReplaceUserPermissions,
  useUserPermissions,
  useReplaceUserBranchAccess,
  useUserBranchAccess,
} from '../../queries/use-administration';
import type {
  CreateManagedUserRequest,
  ManagedUser,
  UpdateManagedUserRequest,
} from '../../../domain/models/administration';
import type { ManagedUserFormValues } from '../../models/administration-form';
import { ManagedUserForm } from '../components/ManagedUserForm';
import { ArchiveManagedUserForm } from '../components/ArchiveManagedUserForm';
import { ManagedUserAvatar } from '../components/ManagedUserAvatar';
import { ManagedUserActions } from '../components/ManagedUserActions';
import { ManagedUserCard } from '../components/ManagedUserCard';
import { UserManagementStats } from '../components/UserManagementStats';
import { UserPermissionsForm } from '../components/UserPermissionsForm';
import { UserBranchAccessForm } from '../components/UserBranchAccessForm';
import { permissions, useAuth, useAuthorization } from '@/src/platform/auth';
import {
  AppDataTable,
  type AppDataTableColumn,
  AppIconButton,
  AppListScreen,
  AppModal,
  AppPageHeader,
  AppIcon,
  AppScreen,
  AppStateView,
  AppStatusBadge,
  AppText,
  ConfirmationDialog,
  showToast,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/core/theme';
import { useAppReadOnly } from '@/src/shared/contexts/AppReadOnlyContext';

const editPermissions = [permissions.EditUsers, permissions.ViewRoles] as const;
const createPermissions = [permissions.CreateUsers, permissions.ViewRoles] as const;

type UserFormMode = 'add' | 'edit' | 'view';
type PendingAccountAction = {
  type: 'toggle' | 'revoke';
  user: ManagedUser;
};

export function UserManagementScreen() {
  const { t, i18n } = useTranslation();
  const { theme } = useAppTheme();
  const { session } = useAuth();
  const readOnly = useAppReadOnly();
  const isReadOnly = readOnly.isReadOnly || session?.tenantReadOnly === true;
  const { allowed: canEdit } = useAuthorization({
    requiredPermissions: editPermissions,
    permissionMode: 'all',
  });
  const { allowed: canCreate } = useAuthorization({
    requiredPermissions: createPermissions,
    permissionMode: 'all',
  });
  const { allowed: canViewPermissions } = useAuthorization({ requiredPermissions: [permissions.ViewUserPermissions] });
  const { allowed: canEditPermissions } = useAuthorization({ requiredPermissions: [permissions.EditUserPermissions] });
  const { allowed: canViewBranchAccess } = useAuthorization({ requiredPermissions: [permissions.ViewUserBranchAccess] });
  const { allowed: canEditBranchAccess } = useAuthorization({ requiredPermissions: [permissions.EditUserBranchAccess] });
  const { allowed: canArchive } = useAuthorization({ requiredPermissions: [permissions.ArchiveUsers] });
  const { allowed: canRestore } = useAuthorization({ requiredPermissions: [permissions.RestoreUsers] });
  const canLoadRoles = canCreate || canEdit;
  const [selectedUserFilters, setSelectedUserFilters] = useState<string[]>([]);
  const usersQuery = useManagedUsers(selectedUserFilters.includes('includeArchived'));
  const companiesQuery = useAssignableCompanies();
  const rolesQuery = useRoleOptions(canLoadRoles);
  const createMutation = useCreateManagedUser();
  const saveMutation = useSaveManagedUser();
  const toggleMutation = useToggleManagedUser();
  const unlockMutation = useUnlockManagedUser();
  const revokeMutation = useRevokeManagedUserSessions();
  const lifecycleMutation = useChangeManagedUserLifecycle();
  const [lifecycleTarget, setLifecycleTarget] = useState<{
    user: ManagedUser;
    scope: string;
  } | null>(null);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [formMode, setFormMode] = useState<UserFormMode>('view');
  const [formOpen, setFormOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAccountAction | null>(null);
  const [cardsModalOpen, setCardsModalOpen] = useState(false);
  const [permissionsUser, setPermissionsUser] = useState<ManagedUser | null>(null);
  const [branchAccessUser, setBranchAccessUser] = useState<ManagedUser | null>(null);
  const permissionScope = session ? { tenantId: session.tenantId, companyId: session.companyId, userId: session.userId } : null;
  const userPermissionsQuery = useUserPermissions(permissionScope, permissionsUser?.id ?? null);
  const replacePermissionsMutation = useReplaceUserPermissions(permissionScope, permissionsUser?.id ?? null);
  const userBranchAccessQuery = useUserBranchAccess(permissionScope, branchAccessUser?.id ?? null);
  const replaceBranchAccessMutation = useReplaceUserBranchAccess(permissionScope, branchAccessUser?.id ?? null);

  const scopeKey = session ? JSON.stringify([session.tenantId, session.companyId, session.userId]) : null;
  const canChangeLifecycle = useCallback((user: ManagedUser, permission: boolean) =>
    permission && !isReadOnly && scopeKey !== null && user.id !== session?.userId,
  [isReadOnly, scopeKey, session?.userId]);
  const selectLifecycleTarget = useCallback((user: ManagedUser) => {
    const allowed = user.lifecycleStatus === 'active' ? canArchive : canRestore;
    if (scopeKey !== null && canChangeLifecycle(user, allowed)) {
      setLifecycleTarget({ user, scope: scopeKey });
    }
  }, [canArchive, canChangeLifecycle, canRestore, scopeKey]);

  const unlockUser = useCallback(async (user: ManagedUser) => {
    try {
      await unlockMutation.mutateAsync(user.id);
      showToast.success(t('userManagement.unlockedSuccessfully'));
    } catch (error) {
      showToast.error(error, t('userManagement.unlockFailed'));
    }
  }, [t, unlockMutation]);

  const openUserForm = useCallback((mode: UserFormMode, user: ManagedUser) => {
    setEditing(user);
    setFormMode(mode);
    setFormOpen(true);
  }, []);

  const openCreateForm = useCallback(() => {
    setEditing(null);
    setFormMode('add');
    setFormOpen(true);
  }, []);

  const renderUserActions = useCallback((user: ManagedUser) => {
    const archived = user.lifecycleStatus === 'archived';
    const canManageUser = canEdit && !isReadOnly && !archived && user.id !== session?.userId;

    return (
      <ManagedUserActions
        canArchive={!archived && canChangeLifecycle(user, canArchive)}
        canRestore={archived && canChangeLifecycle(user, canRestore)}
        canManage={canManageUser}
        canManagePermissions={canViewPermissions && !archived}
        canManageBranchAccess={canViewBranchAccess && !archived && !user.isDisabled && user.id !== session?.userId}
        onArchive={selectLifecycleTarget}
        onRestore={selectLifecycleTarget}
        onEdit={(selected) => openUserForm('edit', selected)}
        onManagePermissions={setPermissionsUser}
        onManageBranchAccess={setBranchAccessUser}
        onRevokeSessions={(selected) => setPendingAction({ type: 'revoke', user: selected })}
        onToggle={(selected) => setPendingAction({ type: 'toggle', user: selected })}
        onUnlock={(selected) => void unlockUser(selected)}
        onView={(selected) => openUserForm('view', selected)}
        user={user}
      />
    );
  }, [
    canArchive, canChangeLifecycle, canEdit, canRestore, canViewBranchAccess, canViewPermissions, isReadOnly,
    openUserForm, selectLifecycleTarget, session?.userId, unlockUser,
  ]);

  const companyNames = useMemo(
    () => new Map((companiesQuery.data ?? []).map((company) => [
      company.id,
      i18n.language.startsWith('ar') ? company.nameAr : company.nameEn,
    ])),
    [companiesQuery.data, i18n.language],
  );

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const userFilterOptions = useMemo(() => [
    { icon: 'checkmark-circle-outline' as const, label: t('userManagement.active'), value: 'active' },
    { icon: 'pause-circle-outline' as const, label: t('userManagement.disabled'), value: 'disabled' },
    { icon: 'lock-closed-outline' as const, label: t('userManagement.locked'), value: 'locked' },
    { icon: 'archive-outline' as const, label: t('userManagement.includeArchived'), value: 'includeArchived' },
  ], [t]);

  const filteredUsers = useMemo(() => {
    const statuses = selectedUserFilters.filter((value) => value !== 'includeArchived');
    if (statuses.length === 0) return users;
    return users.filter((user) => {
      if (user.lifecycleStatus === 'archived') return true;
      if (statuses.includes('disabled') && user.isDisabled) return true;
      if (statuses.includes('locked') && user.isLocked) return true;
      if (statuses.includes('active') && !user.isDisabled && !user.isLocked) return true;
      return false;
    });
  }, [users, selectedUserFilters]);

  const searchUsers = useCallback(
    (items: readonly ManagedUser[], searchTerm: string) => {
      const query = searchTerm.trim().toLocaleLowerCase(i18n.language);
      if (!query) return items;

      return items.filter((user) => {
        const companyText = user.companyIds
          .map((companyId) => companyNames.get(companyId) ?? '')
          .join(' ');
        return [
          user.firstName,
          user.lastName,
          user.userName,
          user.email,
          user.roles.join(' '),
          companyText,
        ].some((value) => value.toLocaleLowerCase(i18n.language).includes(query));
      });
    },
    [companyNames, i18n.language],
  );

  const columns = useMemo<AppDataTableColumn<ManagedUser>[]>(() => [
    {
      id: 'firstName',
      header: t('userManagement.firstName'),
      width: 170,
      sortValue: (user) => user.firstName,
      render: (user) => (
        <View style={styles.nameCell}>
          <ManagedUserAvatar
            firstName={user.firstName}
            lastName={user.lastName}
            profilePicture={user.profilePicture}
          />
          <AppText numberOfLines={1} variant="bodySmall" weight="700">
            {user.firstName}
          </AppText>
        </View>
      ),
    },
    {
      id: 'lastName',
      header: t('userManagement.lastName'),
      width: 145,
      sortValue: (user) => user.lastName,
      render: (user) => <AppText variant="bodySmall">{user.lastName}</AppText>,
    },
    {
      id: 'userName',
      header: t('userManagement.userName'),
      width: 145,
      sortValue: (user) => user.userName,
      render: (user) => <AppText variant="bodySmall">{user.userName}</AppText>,
    },
    {
      id: 'email',
      header: t('userManagement.email'),
      width: 215,
      sortValue: (user) => user.email,
      render: (user) => <AppText variant="bodySmall">{user.email}</AppText>,
    },
    {
      id: 'roles',
      header: t('userManagement.roles'),
      width: 170,
      sortValue: (user) => user.roles.join(', '),
      render: (user) => (
        <AppText numberOfLines={2} variant="bodySmall">
          {user.roles.join(', ') || t('userManagement.none')}
        </AppText>
      ),
    },
    {
      id: 'companies',
      header: t('userManagement.companies'),
      width: 190,
      sortValue: (user) => user.defaultCompanyId === null
        ? null
        : companyNames.get(user.defaultCompanyId),
      render: (user) => {
        const defaultName = user.defaultCompanyId
          ? companyNames.get(user.defaultCompanyId)
          : null;
        return (
          <View style={styles.primaryCell}>
            <AppText numberOfLines={1} variant="bodySmall">
              {defaultName ?? t('userManagement.noDefaultCompany')}
            </AppText>
            <AppText color="muted" variant="caption">
              {t('userManagement.companyCount', { count: user.companyIds.length })}
            </AppText>
          </View>
        );
      },
    },
    {
      id: 'disabledStatus',
      header: t('userManagement.disabledStatus'),
      width: 125,
      align: 'center',
      sortValue: (user) => user.isDisabled,
      render: (user) => user.lifecycleStatus === 'archived' ? (
        <AppStatusBadge
          color={theme.colors.warning}
          icon="archive-outline"
          label={t('userManagement.archived')}
        />
      ) : (
        <AppStatusBadge
          color={user.isDisabled ? theme.colors.danger : theme.colors.success}
          icon={user.isDisabled ? 'pause-circle-outline' : 'checkmark-circle-outline'}
          label={t(user.isDisabled ? 'userManagement.disabled' : 'userManagement.active')}
        />
      ),
    },
    {
      id: 'lockedStatus',
      header: t('userManagement.lockedStatus'),
      width: 125,
      align: 'center',
      sortValue: (user) => user.isLocked,
      render: (user) => user.lifecycleStatus === 'archived' ? null : (
        <AppStatusBadge
          color={user.isLocked ? theme.colors.danger : theme.colors.success}
          icon={user.isLocked ? 'lock-closed-outline' : 'lock-open-outline'}
          label={t(user.isLocked ? 'userManagement.locked' : 'userManagement.unlocked')}
        />
      ),
    },
    {
      id: 'actions',
      header: t('userManagement.actions'),
      width: 230,
      align: 'center',
      render: renderUserActions,
    },
  ], [companyNames, renderUserActions, t, theme.colors.danger, theme.colors.success, theme.colors.warning]);

  const closeForm = () => {
    if (createMutation.isPending || saveMutation.isPending) return;
    setFormOpen(false);
    setEditing(null);
  };

  const save = async (values: ManagedUserFormValues) => {
    const common: UpdateManagedUserRequest = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      userName: values.userName.trim(),
      email: values.email.trim(),
      roles: values.roles,
      companyIds: values.companyIds,
      defaultCompanyId: values.defaultCompanyId,
    };

    if (formMode === 'add') {
      const request: CreateManagedUserRequest = {
        ...common,
        password: values.password.trim(),
      };
      await createMutation.mutateAsync(request);
      setFormOpen(false);
      showToast.success(t('userManagement.savedSuccessfully'));
      return;
    }

    if (!editing) return;

    const password = values.password.trim();
    await saveMutation.mutateAsync({
      id: editing.id,
      request: common,
      password: password
        ? { newPassword: password, confirmPassword: values.confirmPassword }
        : undefined,
    });
    setFormOpen(false);
    setEditing(null);
    showToast.success(t('userManagement.savedSuccessfully'));
  };

  const confirmAccountAction = async () => {
    if (!pendingAction) return;

    if (pendingAction.type === 'revoke') {
      await revokeMutation.mutateAsync(pendingAction.user.id);
      showToast.success(t('userManagement.sessionsRevokedSuccessfully'));
    } else {
      await toggleMutation.mutateAsync(pendingAction.user.id);
      showToast.success(t(
        pendingAction.user.isDisabled
          ? 'userManagement.enabledSuccessfully'
          : 'userManagement.disabledSuccessfully',
      ));
    }
    setPendingAction(null);
  };

  const loading = usersQuery.isLoading || companiesQuery.isLoading ||
    (canLoadRoles && rolesQuery.isLoading);
  const queryError = usersQuery.error ?? companiesQuery.error ??
    (canLoadRoles ? rolesQuery.error : null);
  const target = lifecycleTarget?.scope === scopeKey ? lifecycleTarget.user : null;
  const archiveTarget = target?.lifecycleStatus === 'active' &&
    canChangeLifecycle(target, canArchive) ? target : null;
  const restoreTarget = target?.lifecycleStatus === 'archived' &&
    canChangeLifecycle(target, canRestore) ? target : null;

  return (
    <AppScreen
      contentContainerStyle={styles.screenContent}
      edges={['left', 'right', 'bottom']}
      refreshControl={
        <RefreshControl
          colors={[theme.colors.primary]}
          onRefresh={() => void Promise.all([
            usersQuery.refetch(),
            companiesQuery.refetch(),
            ...(canLoadRoles ? [rolesQuery.refetch()] : []),
          ])}
          refreshing={usersQuery.isRefetching || companiesQuery.isRefetching ||
            rolesQuery.isRefetching}
          tintColor={theme.colors.primary}
        />
      }>
      <AppPageHeader
        action={(
          <View style={styles.headerActions}>
            <AppIconButton
              color={theme.colors.onPrimary}
              icon="stats-chart-outline"
              label={t('userManagement.viewStatistics')}
              onPress={() => setCardsModalOpen(true)}
              pressedBackgroundColor={theme.colors.secondary}
              style={[styles.statsButton, { backgroundColor: theme.colors.accent }]}
            />
            {canCreate ? (
              <AppIconButton
                color={theme.colors.onPrimary}
                icon="person-add-outline"
                label={t('userManagement.addUser')}
                onPress={openCreateForm}
                pressedBackgroundColor={theme.colors.secondary}
                style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
              />
            ) : null}
          </View>
        )}
        compact
        subtitle={t('userManagement.subtitle')}
        title={t('userManagement.title')}
      />

      {loading ? (
        <AppStateView state="loading" />
      ) : queryError ? (
        <AppStateView
          message={getErrorMessage(queryError, t('feedback.unknownError'))}
          onRetry={() => void usersQuery.refetch()}
          state="error"
        />
      ) : (
        <AppListScreen<ManagedUser, 'table' | 'cards'>
          defaultView="table"
          emptyContent={(
            <AppStateView message={t('userManagement.empty')} state="empty" />
          )}
          filter={{
            options: userFilterOptions,
            values: selectedUserFilters,
            onChange: setSelectedUserFilters,
            modalTitle: t('userManagement.filterByStatus'),
          }}
          items={filteredUsers}
          onSearch={searchUsers}
          searchPlaceholder={t('userManagement.search')}
          showViewLabels
          views={[
            {
              value: 'table',
              defaultPageSize: 5,
              label: t('multiView.table'),
              icon: 'grid-outline',
              paginate: false,
              pageSizeOptions: [5, 10, 25],
              render: (users) => (
                <AppDataTable
                  compactHeader
                  columns={columns}
                  defaultPageSize={5}
                  emptyMessage={t('userManagement.empty')}
                  getRowKey={(user) => user.id}
                  pageSizeOptions={[5, 10, 25]}
                  rows={users}
                />
              ),
            },
            {
              value: 'cards',
              carousel: true,
              getItemKey: (user) => user.id,
              label: t('multiView.cards'),
              icon: 'albums-outline',
              scrollable: true,
              render: (pageUsers) => (
                <View style={styles.cards}>
                  {pageUsers.map((user) => (
                    <ManagedUserCard
                      actions={renderUserActions(user)}
                      defaultCompanyName={user.defaultCompanyId
                        ? companyNames.get(user.defaultCompanyId) ?? t('userManagement.noDefaultCompany')
                        : t('userManagement.noDefaultCompany')}
                      key={user.id}
                      user={user}
                    />
                  ))}
                </View>
              ),
            },
          ]}
        />
      )}

      {formOpen && (formMode === 'add' || editing) ? (
        <ManagedUserForm
          companies={companiesQuery.data ?? []}
          currentCompanyId={session?.companyId ?? 0}
          loading={formMode === 'add' ? createMutation.isPending : saveMutation.isPending}
          mode={formMode}
          onClose={closeForm}
          onSave={save}
          roles={rolesQuery.data ?? []}
          user={editing}
        />
      ) : null}

      {archiveTarget ? (
        <ArchiveManagedUserForm
          key={archiveTarget.id}
          loading={lifecycleMutation.isPending}
          name={`${archiveTarget.firstName} ${archiveTarget.lastName}`}
          onClose={() => setLifecycleTarget(null)}
          onSave={async (reason) => {
            await lifecycleMutation.mutateAsync({ id: archiveTarget.id, reason });
            setLifecycleTarget(null);
            showToast.success(t('userManagement.archivedSuccessfully'));
          }}
        />
      ) : null}
      {restoreTarget ? (
        <ConfirmationDialog
          confirmIcon="refresh-outline"
          confirmLabel={t('userManagement.restoreUser')}
          description={t('userManagement.restoreDescription', {
            name: `${restoreTarget.firstName} ${restoreTarget.lastName}`,
          })}
          loading={lifecycleMutation.isPending}
          onCancel={() => setLifecycleTarget(null)}
          onConfirm={async () => {
            await lifecycleMutation.mutateAsync({ id: restoreTarget.id });
            setLifecycleTarget(null);
            showToast.success(t('userManagement.restoredSuccessfully'));
          }}
          title={t('userManagement.restoreUser')}
          visible
        />
      ) : null}

      <AppModal
        closeLabel={t('common.close')}
        icon="stats-chart-outline"
        onClose={() => setCardsModalOpen(false)}
        scrollable={false}
        sheetStyle={styles.statsModal}
        title={t('userManagement.statistics')}
        visible={cardsModalOpen}>
        <UserManagementStats layout="vertical" users={filteredUsers} />
      </AppModal>
      {permissionsUser && canViewPermissions ? <UserPermissionsForm
        key={`${permissionScope?.tenantId}:${permissionScope?.companyId}:${permissionsUser.id}`}
        canEdit={canEditPermissions}
        error={userPermissionsQuery.error}
        loading={userPermissionsQuery.isLoading || replacePermissionsMutation.isPending}
        onClose={() => setPermissionsUser(null)}
        onReload={async () => (await userPermissionsQuery.refetch()).data}
        onSave={async (permissions, expectedRevision) => {
          if (!canViewPermissions || !canEditPermissions) return;
          await replacePermissionsMutation.mutateAsync({ permissions, expectedRevision });
          await userPermissionsQuery.refetch();
        }}
        value={userPermissionsQuery.data}
        visible={permissionsUser !== null}
      /> : null}
      {branchAccessUser && canViewBranchAccess ? <UserBranchAccessForm
        key={`branch-access:${permissionScope?.tenantId}:${permissionScope?.companyId}:${branchAccessUser.id}`}
        canEdit={canEditBranchAccess}
        error={userBranchAccessQuery.error}
        loading={userBranchAccessQuery.isLoading || replaceBranchAccessMutation.isPending}
        onClose={() => setBranchAccessUser(null)}
        onReload={async () => (await userBranchAccessQuery.refetch()).data}
        onSave={async (mode, branchIds, expectedRevision) => {
          if (!canViewBranchAccess || !canEditBranchAccess) return;
          await replaceBranchAccessMutation.mutateAsync({ mode, branchIds, expectedRevision });
          await userBranchAccessQuery.refetch();
        }}
        value={userBranchAccessQuery.data}
        visible={branchAccessUser !== null}
      /> : null}

      <ConfirmationDialog
        confirmIcon={
          pendingAction?.type === 'revoke'
            ? 'exit-outline'
            : pendingAction?.user.isDisabled
              ? 'play-circle-outline'
              : 'pause-circle-outline'
        }
        confirmLabel={t(
          pendingAction?.type === 'revoke'
            ? 'userManagement.revokeSessions'
            : pendingAction?.user.isDisabled
              ? 'userManagement.enable'
              : 'userManagement.disable',
        )}
        description={t(
          pendingAction?.type === 'revoke'
            ? 'userManagement.revokeDescription'
            : pendingAction?.user.isDisabled
              ? 'userManagement.enableDescription'
              : 'userManagement.disableDescription',
          {
            name: pendingAction ? `${pendingAction.user.firstName} ${pendingAction.user.lastName}` : '',
          },
        )}
        icon={
          pendingAction?.type === 'revoke'
            ? 'exit-outline'
            : pendingAction?.user.isDisabled
              ? 'play-circle-outline'
              : 'pause-circle-outline'
        }
        loading={toggleMutation.isPending || revokeMutation.isPending}
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmAccountAction}
        title={t(
          pendingAction?.type === 'revoke'
            ? 'userManagement.revokeSessionsTitle'
            : pendingAction?.user.isDisabled
              ? 'userManagement.enableUser'
              : 'userManagement.disableUser',
        )}
        tone={pendingAction?.type === 'revoke'
          ? 'danger'
          : pendingAction?.user.isDisabled ? 'default' : 'warning'}
        visible={pendingAction !== null}
      >
        {pendingAction ? (
          <View style={styles.dialogBody}>
            <View
              style={[
                styles.dialogUserCard,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.border,
                },
              ]}>
              <ManagedUserAvatar
                firstName={pendingAction.user.firstName}
                lastName={pendingAction.user.lastName}
                profilePicture={pendingAction.user.profilePicture}
              />
              <View style={styles.dialogUserInfo}>
                <AppText variant="bodySmall" weight="700">
                  {pendingAction.user.firstName} {pendingAction.user.lastName}
                </AppText>
                <AppText color="muted" variant="caption">
                  {pendingAction.user.email}
                </AppText>
                {pendingAction.user.roles.length > 0 ? (
                  <View style={styles.dialogRolesRow}>
                    {pendingAction.user.roles.map((role) => (
                      <AppStatusBadge
                        color={theme.colors.primary}
                        key={role}
                        label={role}
                        variant="soft"
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            </View>

            {pendingAction.type === 'revoke' ? (
              <View
                style={[
                  styles.dialogNoticeBox,
                  {
                    backgroundColor: theme.colors.surfaceMuted,
                    borderLeftColor: theme.colors.danger,
                    borderLeftWidth: 4,
                  },
                ]}>
                <View style={styles.dialogNoticeTitleRow}>
                  <AppIcon
                    color={theme.colors.danger}
                    name="shield-outline"
                    size={16}
                  />
                  <AppText color="danger" variant="label" weight="700">
                    {t('userManagement.revokeNoticeTitle')}
                  </AppText>
                </View>
                <AppText color="default" variant="bodySmall">
                  {t('userManagement.revokeNoticeDetails')}
                </AppText>
                <AppText color="muted" variant="caption">
                  {t('userManagement.revokeNoticeSafe')}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}
      </ConfirmationDialog>
    </AppScreen>
  );
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

const styles = StyleSheet.create({
  screenContent: { paddingVertical: 8 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statsButton: { width: 36, height: 36, flexShrink: 0 },
  addButton: { width: 36, height: 36, flexShrink: 0 },
  primaryCell: { width: '100%', gap: 2 },
  nameCell: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8 },
  cards: { flexDirection: 'row', alignItems: 'stretch', flexWrap: 'wrap', gap: 12 },
  statsModal: { maxHeight: '95%' },
  dialogBody: {
    gap: 12,
  },
  dialogUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  dialogUserInfo: {
    flex: 1,
    gap: 2,
  },
  dialogRolesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  dialogNoticeBox: {
    padding: 12,
    borderRadius: 8,
    gap: 6,
  },
  dialogNoticeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
