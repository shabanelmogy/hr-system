import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { spacing, useAppTheme } from "@/src/core/theme";
import {
  appRoles,
  permissions,
  useAuth,
  useAuthorization,
} from "@/src/platform/auth";
import { useServerListState } from "@/src/shared/listing";
import {
  AppDataCard,
  AppDataTable,
  AppDateTimeField,
  AppFilterFormButton,
  AppIconButton,
  AppListScreen,
  AppPageHeader,
  AppScreen,
  AppSelectField,
  AppStateView,
  AppStatusBadge,
  AppText,
  AppTextField,
  type AppDataTableColumn,
} from "@/src/shared/components";
import {
  statuses,
  templates,
  type MessageLog,
  type MessageLogCriteria,
  type MessageStatus,
  type MessageTemplate,
} from "../../domain/message-log";
import { MessageLogDetail } from "../components/MessageLogDetail";
import { useMessageLogExport } from "../hooks/use-message-log-export";
import { useMessageLogs } from "../queries/use-message-logs";

interface Filters {
  from: string;
  to: string;
  recipient: string;
  status: MessageStatus | "";
  template: MessageTemplate | "";
}
const initialFilters: Filters = {
  from: "",
  to: "",
  recipient: "",
  status: "",
  template: "",
};

export function MessageLogsScreen() {
  const { session, isSwitchingCompany, isServerAuthenticated } = useAuth();
  if (isSwitchingCompany)
    return (
      <AppScreen>
        <AppStateView state="loading" />
      </AppScreen>
    );
  return (
    <MessageLogsWorkspace
      key={JSON.stringify([
        session?.userId,
        session?.tenantId,
        session?.companyId,
        session?.roles,
        isServerAuthenticated,
      ])}
    />
  );
}

function MessageLogsWorkspace() {
  const { t, i18n } = useTranslation();
  const { theme } = useAppTheme();
  const { session } = useAuth();
  const { allowed: canView } = useAuthorization({
    requiredPermissions: [permissions.ViewMessageLogs],
  });
  const { allowed: canExport } = useAuthorization({
    requiredPermissions: [permissions.ExportMessageLogs],
  });
  const allowed =
    canView &&
    Boolean(session?.tenantId && session.companyId) &&
    !session?.roles.includes(appRoles.superAdmin);
  const list = useServerListState<"startedOnUtc", Filters>({
    initialFilters,
    initialPageSize: 25,
  });
  const [draft, setDraft] = useState<Filters>(initialFilters);
  const [selected, setSelected] = useState<string | null>(null);
  const filters = list.state.filters;
  const criteria: MessageLogCriteria = {
    page: list.state.page + 1,
    pageSize: list.state.pageSize,
    ...(list.state.search.trim() ? { search: list.state.search.trim() } : {}),
    ...(filters.from ? { fromUtc: filters.from + "T00:00:00.000Z" } : {}),
    ...(filters.to ? { toUtc: filters.to + "T23:59:59.999Z" } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.template ? { templateId: filters.template } : {}),
    ...(filters.recipient.trim()
      ? { recipient: filters.recipient.trim() }
      : {}),
  };
  const invalid = Boolean(
    filters.from && filters.to && filters.from > filters.to,
  );
  const invalidDraft = Boolean(draft.from && draft.to && draft.from > draft.to);
  const queries = useMessageLogs(criteria, allowed && !invalid, selected);
  const exporter = useMessageLogExport(queries.active && canExport);
  const columns = useMemo<AppDataTableColumn<MessageLog>[]>(
    () => [
      {
        id: "started",
        header: t("messageLogs.started"),
        width: 175,
        render: (item) => (
          <AppText>
            {new Date(item.startedOnUtc).toLocaleString(i18n.language)}
          </AppText>
        ),
      },
      {
        id: "subject",
        header: t("messageLogs.subject"),
        width: 220,
        render: (item) => <AppText>{item.subject}</AppText>,
      },
      {
        id: "recipient",
        header: t("messageLogs.recipient"),
        width: 190,
        render: (item) => <AppText>{item.recipient}</AppText>,
      },
      {
        id: "template",
        header: t("messageLogs.template"),
        width: 165,
        render: (item) => (
          <AppText>{t(`messageLogs.templates.${item.templateId}`)}</AppText>
        ),
      },
      {
        id: "status",
        header: t("messageLogs.status"),
        width: 150,
        render: (item) => (
          <AppStatusBadge
            color={
              item.status === "accepted"
                ? theme.colors.success
                : theme.colors.textMuted
            }
            label={t(`messageLogs.statuses.${item.status}`)}
            variant="soft"
          />
        ),
      },
      {
        id: "cause",
        header: t("messageLogs.cause"),
        width: 170,
        render: (item) => (
          <AppText>
            {item.cause
              ? t(`messageLogs.causes.${item.cause}`)
              : t("messageLogs.notAvailable")}
          </AppText>
        ),
      },
      {
        id: "duration",
        header: t("messageLogs.duration"),
        width: 110,
        render: (item) => (
          <AppText>{item.durationMs ?? t("messageLogs.notAvailable")}</AppText>
        ),
      },
      {
        id: "details",
        header: "",
        width: 60,
        render: (item) => (
          <AppIconButton
            icon="eye-outline"
            label={t("messageLogs.details")}
            onPress={() => setSelected(item.id)}
          />
        ),
      },
    ],
    [t, i18n.language, theme.colors.success, theme.colors.textMuted],
  );
  if (!allowed)
    return (
      <AppScreen>
        <AppStateView state="error" message={t("messageLogs.forbidden")} />
      </AppScreen>
    );
  if (!queries.isOnline)
    return (
      <AppScreen>
        <AppStateView state="error" message={t("messageLogs.onlineRequired")} />
      </AppScreen>
    );
  if (!invalid && !queries.active)
    return (
      <AppScreen>
        <AppStateView state="error" message={t("messageLogs.forbidden")} />
      </AppScreen>
    );
  const items = queries.active ? (queries.list.data?.items ?? []) : [];
  const feedback = invalid ? (
    <AppStateView state="error" message={t("messageLogs.invalidRange")} />
  ) : queries.list.isPending ? (
    <AppStateView state="loading" />
  ) : queries.list.isError ? (
    <AppStateView
      state="error"
      message={t("messageLogs.loadFailed")}
      onRetry={() => void queries.list.refetch()}
    />
  ) : (
    <AppStateView state="empty" message={t("messageLogs.empty")} />
  );
  return (
    <AppScreen edges={["left", "right", "bottom"]}>
      <AppPageHeader title={t("messageLogs.title")} subtitle="" />
      {exporter.failed && (
        <AppStateView state="error" message={t("messageLogs.exportFailed")} />
      )}
      <AppListScreen<MessageLog, "table" | "cards">
        items={items}
        defaultView="table"
        showViewLabels
        isFetching={queries.list.isFetching}
        searchValue={list.searchInput}
        onSearchChange={(value) => list.setSearchInput(value.slice(0, 200))}
        searchPlaceholder={t("messageLogs.search")}
        emptyContent={feedback}
        searchActions={
          canExport ? (
            <AppIconButton
              icon="download-outline"
              label={t("messageLogs.export")}
              disabled={!queries.active || exporter.pending}
              onPress={() => void exporter.exportLogs(criteria)}
            />
          ) : undefined
        }
        filterControl={
          <AppFilterFormButton
            buttonLabel={t("messageLogs.filters")}
            modalTitle={t("messageLogs.filters")}
            activeCount={Object.values(filters).filter(Boolean).length}
            onOpen={() => setDraft(filters)}
            onApply={() => {
              list.setFilters(draft);
              setSelected(null);
            }}
            onClear={() => setDraft(initialFilters)}
          >
            <AppDateTimeField
              allowWhenReadOnly
              label={t("messageLogs.fromUtc")}
              value={draft.from}
              onChangeValue={(from) =>
                setDraft((value) => ({ ...value, from }))
              }
            />
            <AppDateTimeField
              allowWhenReadOnly
              label={t("messageLogs.toUtc")}
              value={draft.to}
              onChangeValue={(to) => setDraft((value) => ({ ...value, to }))}
              error={invalidDraft ? t("messageLogs.invalidRange") : undefined}
            />
            <AppTextField
              allowWhenReadOnly
              label={t("messageLogs.recipient")}
              value={draft.recipient}
              maxLength={254}
              onChangeText={(recipient) =>
                setDraft((value) => ({ ...value, recipient }))
              }
            />
            <AppSelectField
              allowWhenReadOnly
              label={t("messageLogs.status")}
              value={draft.status}
              onChange={(status) => setDraft((value) => ({ ...value, status }))}
              options={[
                {
                  value: "",
                  label: t("messageLogs.all"),
                  icon: "apps-outline",
                },
                ...statuses.map((value) => ({
                  value,
                  label: t(`messageLogs.statuses.${value}`),
                  icon: "mail-outline" as const,
                })),
              ]}
            />
            <AppSelectField
              allowWhenReadOnly
              label={t("messageLogs.template")}
              value={draft.template}
              onChange={(template) =>
                setDraft((value) => ({ ...value, template }))
              }
              options={[
                {
                  value: "",
                  label: t("messageLogs.all"),
                  icon: "apps-outline",
                },
                ...templates.map((value) => ({
                  value,
                  label: t(`messageLogs.templates.${value}`),
                  icon: "mail-outline" as const,
                })),
              ]}
            />
          </AppFilterFormButton>
        }
        serverPagination={{
          page: list.state.page,
          pageSize: list.state.pageSize,
          totalItems: queries.active ? (queries.list.data?.totalCount ?? 0) : 0,
          pageSizeOptions: [10, 25, 50, 100],
          onPageChange: list.setPage,
          onPageSizeChange: list.setPageSize,
        }}
        views={[
          {
            value: "table",
            icon: "grid-outline",
            label: t("multiView.table"),
            paginate: false,
            render: (rows) => (
              <AppDataTable
                rows={rows}
                columns={columns}
                getRowKey={(item) => item.id}
                showPagination={false}
              />
            ),
          },
          {
            value: "cards",
            icon: "albums-outline",
            label: t("multiView.cards"),
            getItemKey: (item) => item.id,
            render: (rows) => (
              <View style={styles.cards}>
                {rows.map((item) => (
                  <AppDataCard key={item.id} padding="md">
                    <View style={styles.cards}>
                      <AppText variant="titleSmall">
                        {item.subject ||
                          t(`messageLogs.templates.${item.templateId}`)}
                      </AppText>
                      <AppText>{item.recipient}</AppText>
                      <AppText>
                        {new Date(item.startedOnUtc).toLocaleString(
                          i18n.language,
                        )}
                      </AppText>
                      <AppStatusBadge
                        color={
                          item.status === "accepted"
                            ? theme.colors.success
                            : theme.colors.textMuted
                        }
                        label={t(`messageLogs.statuses.${item.status}`)}
                        variant="soft"
                      />
                      <AppIconButton
                        icon="eye-outline"
                        label={t("messageLogs.details")}
                        onPress={() => setSelected(item.id)}
                      />
                    </View>
                  </AppDataCard>
                ))}
              </View>
            ),
          },
        ]}
      />
      {selected && queries.active && (
        <MessageLogDetail
          id={selected}
          detail={queries.detail.data}
          pending={queries.detail.isPending}
          failed={queries.detail.isError}
          onRetry={() => void queries.detail.refetch()}
          onClose={() => setSelected(null)}
        />
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({ cards: { gap: spacing.sm } });
