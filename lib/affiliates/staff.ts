import "server-only";

import { getAdminIdentity } from "@/lib/admin/access";
import { canUseGrowthPortal } from "@/lib/admin/growth/access";

export async function getAffiliateStaff(portal: "admin" | "manager") {
  const identity = await getAdminIdentity();
  if (!identity?.canAccessAdmin) return null;
  if (portal === "manager") return canUseGrowthPortal(identity) ? identity : null;
  return identity.isSuperUser || (identity.modules.growth_marketing && identity.canAccessFinancials) ? identity : null;
}
