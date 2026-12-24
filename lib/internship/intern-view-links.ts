export type InternSearchParams = Record<string, string | string[] | undefined>;

export function firstInternParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export function internViewIdFromParams(params: InternSearchParams) {
  return firstInternParam(params.view).trim();
}

/** Keep manager/admin assistance on the same intern while they move around the portal. */
export function withInternView(href: string, viewId?: string | null) {
  const id = String(viewId || "").trim();
  if (!id) return href;
  const [path, query = ""] = href.split("?");
  const params = new URLSearchParams(query);
  params.set("view", id);
  const next = params.toString();
  return next ? `${path}?${next}` : path;
}
