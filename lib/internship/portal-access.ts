export type InternPortalIdentity = { intern: boolean; avatarUrl: string };

export function parseInternPortalIdentity(payload: unknown): InternPortalIdentity {
  const row = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  if (row.intern !== true) return { intern: false, avatarUrl: "" };
  return { intern: true, avatarUrl: typeof row.avatarUrl === "string" ? row.avatarUrl.trim() : "" };
}

export async function fetchInternPortalIdentity(): Promise<InternPortalIdentity> {
  const missing = { intern: false, avatarUrl: "" };
  try {
    const response = await fetch("/api/internship/access", {
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) return missing;
    return parseInternPortalIdentity(await response.json());
  } catch {
    return missing;
  }
}
