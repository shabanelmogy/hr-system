import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/src/platform/auth";
import { useConnectivity } from "@/src/core/offline";
import { messageLogUseCases } from "../../composition/message-log-use-cases";
import type { MessageLogCriteria } from "../../domain/message-log";

export function useMessageLogs(
  criteria: MessageLogCriteria,
  enabled: boolean,
  id: string | null,
) {
  const { session, isServerAuthenticated, isSwitchingCompany } = useAuth();
  const { isOnline } = useConnectivity();
  const scope = [
    "message-logs",
    session?.userId,
    session?.tenantId,
    session?.companyId,
  ] as const;
  const active =
    enabled &&
    isOnline &&
    isServerAuthenticated &&
    !isSwitchingCompany &&
    Boolean(session?.tenantId && session?.companyId);
  const list = useQuery({
    queryKey: [...scope, "list", criteria],
    queryFn: ({ signal }) => messageLogUseCases.list(criteria, signal),
    enabled: active,
    gcTime: 0,
    retry: false,
    meta: { persist: false },
  });
  const detail = useQuery({
    queryKey: [...scope, "detail", id],
    queryFn: ({ signal }) =>
      id
        ? messageLogUseCases.detail(id, signal)
        : Promise.reject(Error("Message ID is required")),
    enabled: active && id !== null,
    gcTime: 0,
    retry: false,
    meta: { persist: false },
  });
  return { list, detail, isOnline, active };
}
