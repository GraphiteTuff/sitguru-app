/** Private, human-readable dashboard addresses. Identifiers are labels, never authorization. */
export const RESERVED_INTERN_SEGMENTS = new Set([
  "announcements", "assignments", "calendar", "campus-growth", "check-ins", "community-studio",
  "content", "files", "final-project", "grades", "growth", "help", "hr-onboarding", "insights",
  "learning", "login", "manage", "messages", "metrics", "milestones", "onboarding", "pack-crm",
  "pack-followups", "portfolio", "referrals", "request", "resources", "results", "settings",
  "social-intelligence", "time", "toolkit", "training", "work",
]);
const SCHOOL_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STUDENT_SLUG = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*(?:--[a-f0-9]{8,32})?$/u;
export type NamedDashboardIntern = { id: string; fullName: string; preferredName?: string | null };

export function schoolDashboardSegment(slug: string) {
  if (!SCHOOL_SLUG.test(slug) || slug.length > 80) return null;
  return RESERVED_INTERN_SEGMENTS.has(slug) || slug.startsWith("u-") ? `u-${slug}` : slug;
}

export function schoolSlugFromDashboardSegment(segment: string) {
  const slug = segment.startsWith("u-") ? segment.slice(2) : segment;
  return schoolDashboardSegment(slug) === segment ? slug : null;
}

export function internFirstNameSlug(intern: NamedDashboardIntern) {
  const name = (intern.preferredName?.trim() || intern.fullName.trim()).split(/\s+/)[0] || "";
  return name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "") || "student";
}

function compactId(id: string) {
  return id.replaceAll("-", "").toLowerCase();
}

export function studentDashboardSegment(intern: NamedDashboardIntern, roster: readonly NamedDashboardIntern[]) {
  const base = internFirstNameSlug(intern);
  const others = roster.filter(row => row.id !== intern.id && internFirstNameSlug(row) === base);
  if (!others.length) return base;
  const id = compactId(intern.id);
  const length = [8, 12, 16, 24, 32].find(size => others.every(row => !compactId(row.id).startsWith(id.slice(0, size)))) || 32;
  return `${base}--${id.slice(0, length)}`;
}

export function namedInternDashboardPath(schoolSlug: string, intern: NamedDashboardIntern, roster: readonly NamedDashboardIntern[]) {
  const school = schoolDashboardSegment(schoolSlug);
  if (!school) return null;
  const student = studentDashboardSegment(intern, roster);
  return `/intern/${school}/${encodeURIComponent(student)}`;
}

/** Never pick an arbitrary student when a name is shared. A previously issued suffix remains usable. */
export function resolveNamedDashboardStudent(student: string, roster: readonly NamedDashboardIntern[]) {
  if (!STUDENT_SLUG.test(student) || student.length > 104) return null;
  const [base, suffix] = student.split("--");
  const matches = roster.filter(row => internFirstNameSlug(row) === base && (!suffix || compactId(row.id).startsWith(suffix)));
  return matches.length === 1 ? matches[0] : null;
}

export function isNamedInternDashboardPath(path: string) {
  const match = /^\/intern\/([^/]+)\/([^/]+)\/?$/.exec(path);
  if (!match) return false;
  try {
    return Boolean(schoolSlugFromDashboardSegment(decodeURIComponent(match[1])) && STUDENT_SLUG.test(decodeURIComponent(match[2])));
  } catch {
    return false;
  }
}

/** Preserve legacy flash notices and tabs without exposing the internal preview ID on the home URL. */
export function withNamedDashboardQuery(path: string, params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "view") continue;
    for (const entry of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, entry);
  }
  return query.size ? `${path}?${query}` : path;
}
