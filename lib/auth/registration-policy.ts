// This is only an optimization for obviously grandfathered users. The database
// controls the exact activation instant; a local device cannot change it.
export const REGISTRATION_EARLIEST = Date.parse("2026-12-31T00:00:00-05:00");
export const REGISTRATION_PATH = "/registration/complete";
export function mayRequireRegistration(createdAt: string | undefined) {
  return !createdAt || !Number.isFinite(Date.parse(createdAt)) || Date.parse(createdAt) >= REGISTRATION_EARLIEST;
}
export function normalizeRegistrationPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return /^[2-9]\d{9}$/.test(national) ? "+1" + national : "";
}
export function validRegistrationEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
export function validRegistrationName(name: string) {
  const clean = name.trim().replace(/\s+/g, " ");
  return clean.length <= 160 && clean.split(" ").length >= 2;
}
export function registrationNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") ||
      value.startsWith(REGISTRATION_PATH) || value.startsWith("/api/") || value.startsWith("/auth/")) return "/login/route";
  return value;
}
export function registrationExemptPath(path: string) {
  // Auth exchanges, consent/verification and the registration form must remain reachable.
  return path === REGISTRATION_PATH || path === "/terms" || path === "/privacy" ||
    path === "/login" || path === "/signup" || path === "/logout" ||
    /\/(login|signup|logout)$/.test(path) || path.startsWith("/auth/") ||
    path.startsWith("/api/auth/") || path === "/api/zip-lookup" ||
    path === "/api/geo/zip" || path === "/api/location/zip" ||
    /\.[a-z0-9]{2,6}$/i.test(path);
}

export function registrationCompletionPath(next: string) {
  return REGISTRATION_PATH + "?next=" + encodeURIComponent(registrationNext(next));
}
