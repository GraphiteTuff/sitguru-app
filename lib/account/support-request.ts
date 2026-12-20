export const ACCOUNT_REQUESTS = {
  pause: { title: "Pause Guru services", confirmation: "PAUSE" },
  deactivate: { title: "Deactivate account", confirmation: "DEACTIVATE" },
  delete: { title: "Delete account", confirmation: "DELETE" },
  data: { title: "Request a copy of account data", confirmation: "REQUEST" },
} as const;
export type AccountRequestKind = keyof typeof ACCOUNT_REQUESTS;

export function parseAccountRequest(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const body = input as Record<string, unknown>;
  if (typeof body.kind !== "string" || !Object.hasOwn(ACCOUNT_REQUESTS, body.kind)) return null;
  const kind = body.kind as AccountRequestKind;
  if (body.confirmation !== ACCOUNT_REQUESTS[kind].confirmation || body.acknowledged !== true) return null;
  if (typeof body.reason !== "string" || body.reason.length > 1000) return null;
  return { kind, reason: body.reason.trim(), title: ACCOUNT_REQUESTS[kind].title };
}
