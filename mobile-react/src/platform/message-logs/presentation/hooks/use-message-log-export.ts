import { useCallback, useEffect, useRef, useState } from "react";
import * as Sharing from "expo-sharing";
import { createSensitiveCacheFile } from "@/src/core/storage/sensitive-file-cache";
import { messageLogUseCases } from "../../composition/message-log-use-cases";
import type { MessageLogCriteria } from "../../domain/message-log";

export function useMessageLogExport(allowed: boolean) {
  const controller = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(
    () => () => {
      controller.current?.abort();
      controller.current = null;
    },
    [],
  );
  const exportLogs = useCallback(
    async (criteria: MessageLogCriteria) => {
      if (!allowed || controller.current) return;
      const request = new AbortController();
      controller.current = request;
      setPending(true);
      setFailed(false);
      try {
        const bytes = await messageLogUseCases.export(criteria, request.signal);
        if (!(await Sharing.isAvailableAsync()))
          throw Error("File sharing unavailable");
        request.signal.throwIfAborted();
        const file = createSensitiveCacheFile("download", "message-logs.xlsx");
        try {
          file.write(new Uint8Array(bytes));
          await Sharing.shareAsync(file.uri, {
            mimeType:
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            UTI: "org.openxmlformats.spreadsheetml.sheet",
          });
        } finally {
          if (file.exists) file.delete();
        }
      } catch {
        if (!request.signal.aborted) setFailed(true);
      } finally {
        if (controller.current === request) {
          controller.current = null;
          setPending(false);
        }
      }
    },
    [allowed],
  );
  return { pending, failed, exportLogs };
}
