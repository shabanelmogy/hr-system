import { ROUTES } from "@/src/core/constants/routes";
import { RouteGuard } from "@/src/platform/auth";
import { MessageLogsScreen } from "@/src/platform/message-logs";

export default function MessageLogsRoute() {
  return (
    <RouteGuard path={ROUTES.messageLogs}>
      <MessageLogsScreen />
    </RouteGuard>
  );
}
