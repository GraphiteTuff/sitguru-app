import "server-only";

import { isAdminRole, isSuperUserRole } from "@/lib/admin/access";
import { isFinanceRole } from "@/lib/admin/financials/access";
import { isGrowthOnlyRole } from "@/lib/admin/growth-paths";
import { effectivePortalModules, parsePortalAreas, portalAreasIncludeFinancials } from "@/lib/admin/portal-areas";
import { isHardcodedSuperUserEmail } from "@/lib/admin/super-users";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function getAffiliateStaff(portal: "admin" | "manager") {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const hqOwner = Boolean(user.email_confirmed_at && isHardcodedSuperUserEmail(user.email));
  if (hqOwner) return { id: user.id, isSuperUser: true };

  // HQ assignments are maintained by staff. Self-service profile fields cannot authorize program actions.
  const { data: assignment, error } = await supabaseAdmin
    .from("admin_user_access")
    .select("role_key,portal_areas")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (error || typeof assignment?.role_key !== "string" || !isAdminRole(assignment.role_key)) return null;

  const role = assignment.role_key.trim().toLowerCase();
  if (role.endsWith("_viewer")) return null;
  const isSuperUser = isSuperUserRole(role);
  if (isSuperUser) return { id: user.id, isSuperUser };

  const areas = parsePortalAreas(assignment.portal_areas);
  const modules = effectivePortalModules({ role, portalAreas: areas });
  const canAccessFinancials = areas ? portalAreasIncludeFinancials(areas) : isFinanceRole(role);
  if (portal === "manager" ? !isGrowthOnlyRole(role) : !modules.growth_marketing || !canAccessFinancials) return null;

  return { id: user.id, isSuperUser };
}
