export const CATEGORIES = ["Founder updates", "Internship updates", "Action required", "Campus growth", "Marketing", "Recognition", "Training", "General", "Urgent"] as const;
export const MEMBER_AUDIENCES = ["guru", "pet_parent", "ambassador", "managers", "company"] as const;
export type Target = { kind: "intern" | "member"; id: string; name: string; userId: string | null };
export type InternTarget = { id: string; fullName: string; preferredName?: string; userId: string | null; cohortId: string; universityId: string; departmentId?: string | null; managerUserId?: string | null; status: string; portalEnabled: boolean; isTest?: boolean };
export function internRecipients(interns: InternTarget[], actor: { id: string; kind: "manager" | "supervisor" }, audience: string): Target[] {
  const [kind, value, extra] = audience.split(":");
  if (extra || (kind === "interns" && value)) return [];
  return interns.filter(i => i.portalEnabled && !i.isTest && ["active", "accepted", "approved"].includes(i.status) && (actor.kind === "supervisor" || i.managerUserId === actor.id) && (kind === "interns" || kind === "intern" && i.id === value || kind === "cohort" && i.cohortId === value || kind === "school" && i.universityId === value || kind === "team" && Boolean(value) && i.departmentId === value)).map(i => ({kind:"intern", id:i.id, name:(i.preferredName || i.fullName).trim().split(/\s+/)[0] || "Intern", userId:i.userId}));
}
export function safeResource(raw: string) {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || /[\\\s\u0000-\u001f]/.test(raw)) throw new Error("Use a SitGuru page or resource path beginning with a single slash.");
  const url = new URL(raw,"https://www.sitguru.com");
  if (url.origin !== "https://www.sitguru.com" || url.pathname.startsWith("//")) throw new Error("Invalid resource link.");
  return url.pathname + url.search + url.hash;
}
export function parseDate(raw: string) {
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) throw new Error("Enter a valid UTC date and time.");
  const date = new Date(raw + ":00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,16) !== raw) throw new Error("Enter a valid UTC date and time.");
  return date.toISOString();
}
export function visibleAt(row: { publish_at: string; expires_at: string | null; archived_at?: string | null }, now: string) {
  return !row.archived_at && Date.parse(row.publish_at) <= Date.parse(now) && (!row.expires_at || Date.parse(row.expires_at) > Date.parse(now));
}
