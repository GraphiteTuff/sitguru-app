import type { InternSearchParams } from "./intern-view-links";

export const INTERN_METRICS_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "insights", label: "Insights" },
  { id: "social", label: "Social" },
  { id: "campaigns", label: "Campaigns" },
  { id: "content", label: "Content" },
  { id: "community", label: "Community" },
  { id: "goals", label: "Weekly Goals" },
  { id: "reports", label: "Reports" },
] as const;

function isSection(value: string | null | undefined) {
  return INTERN_METRICS_SECTIONS.some(section => section.id === value);
}

/** Legacy board tabs used view, which is also the intern preview ID. Migrate only known tabs. */
export function legacyInternMetricsHref(params: InternSearchParams): string | null {
  const legacyView = Array.isArray(params.view) ? params.view[0] : params.view;
  if (!legacyView || !isSection(legacyView)) return null;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "view" || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) query.append(key, item);
  }
  if (!query.has("section")) query.set("section", legacyView);
  return `/intern/metrics?${query.toString()}`;
}

export function internMetricsSection(params: Pick<URLSearchParams, "get">) {
  const section = params.get("section");
  return section && isSection(section) ? section : "overview";
}
