"use server";

import { internPortalFirstName } from "@/lib/internship/portal";
import { resolveInternPortalView } from "@/lib/internship/intern-portal-view";

/** The selected identity is returned only after the same staff authorization as the portal. */
export async function loadInternPreviewIdentity(viewId: string) {
  if (typeof viewId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(viewId)) return null;
  const result = await resolveInternPortalView(viewId);
  return result.preview && result.intern?.id === viewId ? { id: result.intern.id, name: internPortalFirstName(result.intern) } : null;
}
