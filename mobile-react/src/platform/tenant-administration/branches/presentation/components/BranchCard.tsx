import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/src/core/theme';
import { AppDataCard, AppIcon, AppIconButton, AppStatusBadge, AppText } from '@/src/shared/components';

import type { Branch } from '../../domain/models/branch';

interface Props {
  item: Branch;
  canEdit: boolean;
  canArchive: boolean;
  canRestore: boolean;
  active?: boolean;
  onEdit: (item: Branch) => void;
  onArchive: (item: Branch) => void;
  onRestore: (item: Branch) => void;
  onView: (item: Branch) => void;
  onViewLogs?: (item: Branch) => void;
}

export function BranchCard({
  item,
  canEdit,
  canArchive,
  canRestore,
  active,
  onEdit,
  onArchive,
  onRestore,
  onView,
  onViewLogs,
}: Props) {
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  const lastPressRef = useRef<number>(0);

  const handleCardPress = () => {
    const now = Date.now();
    if (now - lastPressRef.current < 350) {
      lastPressRef.current = 0;
      onView(item);
    } else {
      lastPressRef.current = now;
    }
  };

  return (
    <AppDataCard active={active} onPress={handleCardPress} padding="sm" style={styles.card}>
      <View style={styles.header}>
        <View
          style={[
            styles.icon,
            { backgroundColor: theme.colors.surfaceMuted, borderRadius: theme.radius.sm },
          ]}
        >
          <AppIcon color={theme.colors.primary} name="business-outline" size={21} />
        </View>
        <View style={styles.name}>
          <AppText numberOfLines={1} variant="label">{item.nameEn}</AppText>
          <AppText color="muted" numberOfLines={1} variant="bodySmall">{item.nameAr}</AppText>
        </View>
        <AppStatusBadge
          color={item.isDeleted ? theme.colors.warning : theme.colors.success}
          label={t(item.isDeleted ? 'organizationalStructure.status.archived' : 'organizationalStructure.status.active')}
        />
      </View>
      <View style={styles.details}>
        <AppText color="muted" variant="caption">{item.code}</AppText>
        <AppText color="muted" numberOfLines={1} variant="caption">
          {t('organizationalStructure.fields.headquarters')}: {t(item.isHeadquarters ? 'organizationalStructure.yes' : 'organizationalStructure.no')}
        </AppText>
        <AppText color="muted" numberOfLines={1} variant="caption">
          {t('organizationalStructure.fields.timeZone')}: {item.timeZoneId ?? '-'}
        </AppText>
      </View>
      <View style={styles.actions}>
        <AppIconButton icon="eye-outline" label={t('organizationalStructure.view')} onPress={() => onView(item)} />
        {onViewLogs ? (
          <AppIconButton icon="time-outline" label={t('actions.changeLog')} onPress={() => onViewLogs(item)} />
        ) : null}
        {canEdit && !item.isDeleted ? (
          <AppIconButton icon="create-outline" label={t('organizationalStructure.edit')} onPress={() => onEdit(item)} />
        ) : null}
        {item.isDeleted
          ? canRestore
            ? <AppIconButton icon="refresh-outline" label={t('organizationalStructure.restore')} onPress={() => onRestore(item)} />
            : null
          : canArchive
            ? <AppIconButton icon="archive-outline" label={t('organizationalStructure.archive')} onPress={() => onArchive(item)} />
            : null}
      </View>
    </AppDataCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 7 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, minWidth: 0 },
  details: { gap: 3 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
});
