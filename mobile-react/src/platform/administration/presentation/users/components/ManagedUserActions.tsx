import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useLocalization } from '@/src/core/localization';
import { useAppTheme } from '@/src/core/theme';
import { AppIconButton } from '@/src/shared/components';
import type { ManagedUser } from '../../../domain/models/administration';

interface ManagedUserActionsProps {
  canArchive: boolean;
  canRestore: boolean;
  canManage: boolean;
  canManagePermissions: boolean;
  canManageBranchAccess?: boolean;
  onEdit: (user: ManagedUser) => void;
  onArchive: (user: ManagedUser) => void;
  onRestore: (user: ManagedUser) => void;
  onManagePermissions: (user: ManagedUser) => void;
  onManageBranchAccess?: (user: ManagedUser) => void;
  onRevokeSessions: (user: ManagedUser) => void;
  onToggle: (user: ManagedUser) => void;
  onUnlock: (user: ManagedUser) => void;
  onView: (user: ManagedUser) => void;
  user: ManagedUser;
}

export function ManagedUserActions({
  canArchive,
  canRestore,
  canManage,
  canManagePermissions,
  canManageBranchAccess,
  onEdit,
  onArchive,
  onRestore,
  onManagePermissions,
  onManageBranchAccess,
  onRevokeSessions,
  onToggle,
  onUnlock,
  onView,
  user,
}: ManagedUserActionsProps) {
  const { t } = useTranslation();
  const { direction } = useLocalization();
  const { theme } = useAppTheme();

  return (
    <View style={[styles.actions, { direction }]}>
      <AppIconButton
        color={theme.colors.secondary}
        icon="eye-outline"
        label={t('userManagement.viewUser')}
        onPress={() => onView(user)}
      />
      {canManage ? (
        <AppIconButton
          color={theme.colors.primary}
          icon="create-outline"
          label={t('userManagement.editUser')}
          onPress={() => onEdit(user)}
        />
      ) : null}
      {canManagePermissions ? (
        <AppIconButton color={theme.colors.primary} icon="key-outline" label={t('userPermissions.action')} onPress={() => onManagePermissions(user)} />
      ) : null}
      {canManageBranchAccess && onManageBranchAccess ? (
        <AppIconButton color={theme.colors.primary} icon="git-branch-outline" label={t('userBranchAccess.action')} onPress={() => onManageBranchAccess(user)} />
      ) : null}
      {canManage && user.isLocked ? (
        <AppIconButton
          color={theme.colors.warning}
          icon="lock-open-outline"
          label={t('userManagement.unlock')}
          onPress={() => onUnlock(user)}
        />
      ) : null}
      {canManage ? (
        <AppIconButton
          color={user.isDisabled ? theme.colors.success : theme.colors.danger}
          icon={user.isDisabled ? 'play-circle-outline' : 'pause-circle-outline'}
          label={t(user.isDisabled ? 'userManagement.enable' : 'userManagement.disable')}
          onPress={() => onToggle(user)}
        />
      ) : null}
      {canManage ? (
        <AppIconButton
          color={theme.colors.danger}
          icon="exit-outline"
          label={t('userManagement.revokeSessions')}
          onPress={() => onRevokeSessions(user)}
        />
      ) : null}
      {canArchive ? (
        <AppIconButton
          color={theme.colors.danger}
          icon="archive-outline"
          label={t('userManagement.archiveUser')}
          onPress={() => onArchive(user)}
        />
      ) : null}
      {canRestore ? (
        <AppIconButton
          color={theme.colors.success}
          icon="refresh-outline"
          label={t('userManagement.restoreUser')}
          onPress={() => onRestore(user)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
});
