import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { spacing } from "@/src/core/theme";
import { AppModal, AppStateView, AppText } from "@/src/shared/components";
import { AppHtmlPreview } from "@/src/shared/components/preview";
import type { MessageLogDetail as Detail } from "../../domain/message-log";

interface Props {
  id: string;
  detail: Detail | undefined;
  pending: boolean;
  failed: boolean;
  onRetry: () => void;
  onClose: () => void;
}

export function MessageLogDetail({
  id,
  detail,
  pending,
  failed,
  onRetry,
  onClose,
}: Props) {
  const { t, i18n } = useTranslation();
  const row = detail?.entry;
  const date = (value: string | null) =>
    value ? new Date(value).toLocaleString(i18n.language) : null;
  const fields = row
    ? [
        ["subject", row.subject],
        ["recipient", row.recipient],
        ["type", t("messageLogs.email")],
        ["template", t(`messageLogs.templates.${row.templateId}`)],
        ["language", t(`messageLogs.languages.${row.language}`)],
        ["started", date(row.startedOnUtc)],
        ["startedUtc", row.startedOnUtc],
        ["completed", date(row.completedOnUtc)],
        ["duration", row.durationMs],
        ["status", t(`messageLogs.statuses.${row.status}`)],
        ["phase", t(`messageLogs.phases.${row.phase}`)],
        ["cause", row.cause ? t(`messageLogs.causes.${row.cause}`) : null],
        ["smtpCode", row.smtpStatusCode],
        ["correlation", row.correlationId],
      ]
    : [];
  return (
    <AppModal
      visible
      title={t("messageLogs.detailTitle")}
      subtitle={id}
      icon="mail-outline"
      closeLabel={t("common.close")}
      onClose={onClose}
      variant="fullScreen"
    >
      {pending ? (
        <AppStateView state="loading" />
      ) : failed ? (
        <AppStateView
          state="error"
          message={t("messageLogs.loadFailed")}
          onRetry={onRetry}
        />
      ) : detail ? (
        <View style={styles.content}>
          <AppText color="muted">{t("messageLogs.acceptanceHint")}</AppText>
          {fields.map(([key, value]) => (
            <View key={key} style={styles.field}>
              <AppText variant="bodySmall" weight="700">
                {t(`messageLogs.${key}`)}
              </AppText>
              <AppText selectable>
                {value ?? t("messageLogs.notAvailable")}
              </AppText>
            </View>
          ))}
          <AppText variant="titleSmall">{t("messageLogs.snapshot")}</AppText>
          <AppText color="muted">{t("messageLogs.snapshotHint")}</AppText>
          {row?.snapshotTruncated && (
            <AppText>{t("messageLogs.truncated")}</AppText>
          )}
          {detail.snapshotHtml ? (
            <AppHtmlPreview
              html={detail.snapshotHtml}
              title={t("messageLogs.snapshot")}
            />
          ) : (
            <AppStateView state="empty" message={t("messageLogs.noSnapshot")} />
          )}
        </View>
      ) : null}
    </AppModal>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  field: { gap: spacing.xs },
});
