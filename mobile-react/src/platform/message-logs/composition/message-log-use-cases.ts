import { connectivityService } from "@/src/core/offline";
import { createMessageLogUseCases } from "../application/message-log-use-cases";
import { messageLogRemote } from "../data/remote/message-log-remote";

export const messageLogUseCases = createMessageLogUseCases(
  messageLogRemote,
  () => connectivityService.getSnapshot().isOnline,
);
