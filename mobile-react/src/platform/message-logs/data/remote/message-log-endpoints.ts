export const messageLogEndpoints = {
  list: "message-logs",
  detail: (id: string) => "message-logs/" + encodeURIComponent(id),
  export: "message-logs/export",
} as const;
