/** Individual intern dashboard destinations for Ava, Jason, and each intern. */

const INTERN_RECORD_ID = /^[0-9a-zA-Z_-]{1,80}$/;
const PORTAL_USER_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isInternRecordId(value: string | null | undefined) {
  return INTERN_RECORD_ID.test(String(value || "").trim());
}

export function isPortalAccountId(value: string | null | undefined) {
  return PORTAL_USER_ID.test(String(value || "").trim());
}

export function managerInternDashboardHref(internId: string) {
  return `/manager/interns/${encodeURIComponent(internId)}`;
}

export function managerInternReviewHref(internId: string) {
  return managerInternDashboardHref(internId);
}

export function managerAssignInternHref(internId: string) {
  return `/manager/assignments?create=true&intern=${encodeURIComponent(internId)}`;
}

export function staffMessageHref(
  audience: "manager" | "intern",
  recipientUserId?: string | null,
) {
  const base = audience === "intern" ? "/intern/messages" : "/manager/messages";
  const recipient = String(recipientUserId || "").trim();
  return isPortalAccountId(recipient)
    ? `${base}?to=${encodeURIComponent(recipient)}`
    : base;
}

export function internDashboardReturnTo(internId: string) {
  return isInternRecordId(internId) ? managerInternDashboardHref(internId) : "";
}

export function allowedStaffReviewReturnTo(
  destination: string,
  internId: string,
  fallback: string,
) {
  const requested = String(destination || "").trim();
  if (requested && requested === internDashboardReturnTo(internId)) return requested;
  return fallback;
}
