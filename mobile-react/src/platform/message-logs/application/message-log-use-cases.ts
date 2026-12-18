import type {
  MessageLogCriteria,
  MessageLogRepository,
} from "../domain/message-log";

export function createMessageLogUseCases(
  repository: MessageLogRepository,
  isOnline: () => boolean,
) {
  function requireOnline(signal?: AbortSignal) {
    signal?.throwIfAborted();
    if (!isOnline()) throw Error("Message history requires a connection");
  }
  return {
    async list(criteria: MessageLogCriteria, signal: AbortSignal) {
      requireOnline(signal);
      return repository.list(criteria, signal);
    },
    async detail(id: string, signal: AbortSignal) {
      requireOnline(signal);
      return repository.detail(id, signal);
    },
    async export(criteria: MessageLogCriteria, signal: AbortSignal) {
      requireOnline(signal);
      return repository.export(criteria, signal);
    },
  };
}
