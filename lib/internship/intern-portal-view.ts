import { createClient } from "@/lib/supabase/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { isGrowthOnlyRole } from "@/lib/admin/growth-paths";
import { canPreviewInternPortal, internshipActorKind } from "@/lib/internship/manager-access";
import { findInternByAccount, findInternById } from "@/lib/internship/queries";
import type { InternshipIntern } from "@/lib/internship/types";
import {
  internViewIdFromParams,
  type InternSearchParams,
} from "@/lib/internship/intern-view-links";

export type { InternSearchParams };
export {
  firstInternParam,
  internViewIdFromParams,
  withInternView,
} from "@/lib/internship/intern-view-links";

export async function readInternSearchParams(
  searchParams?: InternSearchParams | Promise<InternSearchParams>,
) {
  if (!searchParams) return {};
  return await searchParams;
}

export async function resolveInternPortalView(viewId?: string | null): Promise<{
  intern: InternshipIntern | null;
  preview: boolean;
  viewId: string;
}> {
  const requested = String(viewId || "").trim();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { intern: null, preview: false, viewId: requested };

  const ownIntern = await findInternByAccount({
    userId: user.id,
    email: user.email,
  });

  if (!requested || requested === ownIntern?.id) {
    return { intern: ownIntern, preview: false, viewId: requested };
  }

  const admin = await getAdminIdentity();
  const kind = internshipActorKind({
    role: admin?.role,
    isSuperUser: admin?.isSuperUser,
    isIntern: Boolean(ownIntern),
  });
  const target = await findInternById(requested);
  if (
    target &&
    canPreviewInternPortal({
      actor: kind,
      canAccessAdmin: admin?.canAccessAdmin,
      growthOnly: Boolean(admin && isGrowthOnlyRole(admin.role) && !admin.isSuperUser),
      actorUserId: user.id,
      actorInternId: ownIntern?.id,
      targetInternId: target.id,
      managerUserId: target.managerUserId,
    })
  ) {
    return { intern: target, preview: true, viewId: target.id };
  }

  return { intern: ownIntern, preview: false, viewId: requested };
}

export async function loadViewedIntern(
  searchParams?: InternSearchParams | Promise<InternSearchParams>,
) {
  const params = await readInternSearchParams(searchParams);
  return resolveInternPortalView(internViewIdFromParams(params));
}

export async function staffCanAssistInternPortal() {
  const admin = await getAdminIdentity();
  if (!admin) return false;
  const kind = internshipActorKind({
    role: admin.role,
    isSuperUser: admin.isSuperUser,
  });
  return kind === "manager" || kind === "supervisor" || Boolean(admin.canAccessAdmin);
}
