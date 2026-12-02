import "server-only";

import { getAdminIdentity } from "@/lib/admin/access";
import { isGrowthOnlyRole } from "@/lib/admin/growth-paths";
import { isFounderPersonalMarketplaceEmail } from "@/lib/admin/super-users";

export async function getAffiliateStaff(portal: "admin" | "manager") {
  const actor = await getAdminIdentity();
  if (!actor || actor.role.endsWith("_viewer") || isFounderPersonalMarketplaceEmail(actor.email)) {
    return null;
  }
  if (actor.isSuperUser) return { id: actor.id, isSuperUser: true };
  if (portal === "manager" ? !isGrowthOnlyRole(actor.role) :
      !actor.modules.growth_marketing || !actor.canAccessFinancials) return null;
  return { id: actor.id, isSuperUser: false };
}
