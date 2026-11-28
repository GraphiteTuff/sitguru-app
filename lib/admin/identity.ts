import { supabaseAdmin } from "@/lib/supabase/admin";
import { FINANCE_ROLES, isFinanceRole } from "@/lib/admin/finance-roles";
import {
  isFounderPersonalMarketplaceEmail,
  isHardcodedSuperUserEmail,
} from "@/lib/admin/super-users";
import type { AdminNavAccess } from "@/lib/admin/nav-access";
import {
  effectivePortalModules,
  parsePortalAreas,
  portalAreasIncludeFinancials,
} from "@/lib/admin/portal-areas";

/** Roles that unlock general /admin access across SitGuru. */
export const ADMIN_ROLES = [
  ...FINANCE_ROLES,
  "admin",
  "founder",
  "support_admin",
  "operations",
  "operations_admin",
  "moderator",
  "hr_admin",
  "billing_admin",
  "sales_admin",
  "marketing_admin",
  "social_community_manager",
  "partner_admin",
  "customer_service",
  "trust_safety_admin",
  "guru_approvals_admin",
  "tech_support_admin",
  "technical_support",
  "systems_admin",
  "developer_admin",
  "executive_viewer",
  "finance_viewer",
  "support_viewer",
  "marketing_viewer",
] as const;

const SUPER_USER_ROLES = new Set([
  "founder",
  "owner",
  "super_admin",
  "super_user",
]);

const MANAGE_USERS_ROLES = new Set([
  "founder",
  "owner",
  "super_admin",
  "hr_admin",
  "tech_support_admin",
  "systems_admin",
]);

const RESET_PASSWORD_ROLES = new Set([
  "founder",
  "owner",
  "super_admin",
  "hr_admin",
  "support_admin",
  "customer_service",
  "tech_support_admin",
  "technical_support",
  "systems_admin",
]);

export type AdminIdentity = {
  id: string;
  email: string;
  role: string;
  canAccessAdmin: boolean;
  canAccessFinancials: boolean;
  canManageUsers: boolean;
  canManageRoles: boolean;
  canResetPasswords: boolean;
  isSuperUser: boolean;
  portalAreas: string[] | null;
  modules: AdminNavAccess;
};

function getEnvAdminEmails() {
  return String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperUserRole(role: string | null | undefined) {
  return SUPER_USER_ROLES.has(
    String(role || "")
      .trim()
      .toLowerCase(),
  );
}

export function isAdminRole(role: string | null | undefined) {
  const normalized = String(role || "")
    .trim()
    .toLowerCase();

  if (!normalized) return false;

  return (
    ADMIN_ROLES.includes(normalized as (typeof ADMIN_ROLES)[number]) ||
    isSuperUserRole(normalized)
  );
}

function normalizeRoleCandidate(value: unknown) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

/** Map legacy / mistaken keys onto canonical admin roles. */
function canonicalizeRole(role: string, accessLevel?: string | null) {
  const normalized = normalizeRoleCandidate(role);
  const level = normalizeRoleCandidate(accessLevel);

  if (
    normalized === "super_user" ||
    normalized === "superuser" ||
    level === "super_user" ||
    level === "superuser"
  ) {
    return "super_admin";
  }

  if (normalized === "administrator" || normalized === "sitguru_admin") {
    return "admin";
  }

  return normalized;
}

function buildCapabilities(role: string, explicitFinance = false) {
  const normalized = role.trim().toLowerCase();
  const isSuperUser = isSuperUserRole(normalized);

  return {
    canAccessAdmin: isAdminRole(normalized) || isSuperUser,
    canAccessFinancials:
      isSuperUser || isFinanceRole(normalized) || explicitFinance,
    canManageUsers: isSuperUser || MANAGE_USERS_ROLES.has(normalized),
    canManageRoles: isSuperUser,
    canResetPasswords: isSuperUser || RESET_PASSWORD_ROLES.has(normalized),
    isSuperUser,
  };
}

/** Same established role resolution for an already verified cookie or Bearer user. */
export async function resolveAdminIdentityForUser(user: {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
}): Promise<AdminIdentity | null> {
  const email = String(user.email || "").toLowerCase();
  const envEmails = getEnvAdminEmails();

  // Match proxy.ts / admin login: hardcoded HQ emails + env allowlist.
  if (user.email_confirmed_at && (isHardcodedSuperUserEmail(email) || envEmails.includes(email))) {
    const caps = buildCapabilities("super_admin");
    return {
      id: user.id,
      email,
      role: "super_admin",
      portalAreas: null,
      modules: effectivePortalModules({
        role: "super_admin",
        isSuperUser: true,
        portalAreas: null,
      }),
      ...caps,
    };
  }

  // Founder personal marketplace login may preview Ava's Growth / Manager Desk
  // as social_community_manager — never full HQ Super Admin.
  if (user.email_confirmed_at && isFounderPersonalMarketplaceEmail(email)) {
    const caps = buildCapabilities("social_community_manager");
    return {
      id: user.id,
      email,
      role: "social_community_manager",
      portalAreas: null,
      modules: effectivePortalModules({
        role: "social_community_manager",
        portalAreas: null,
      }),
      ...caps,
    };
  }

  // Profile and marketplace roles are self-service identity data. Only an
  // active HQ assignment for the authenticated user ID grants staff access.
  const { data: assignment, error } = await supabaseAdmin
    .from("admin_user_access")
    .select("role_key,access_level,portal_areas")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !assignment) return null;
  const role = canonicalizeRole(assignment.role_key, assignment.access_level);
  if (!isAdminRole(role)) return null;

  const portalAreas = parsePortalAreas(assignment.portal_areas);
  const caps = buildCapabilities(role);
  const modules = effectivePortalModules({ role, isSuperUser: caps.isSuperUser, portalAreas });
  if (portalAreas && !caps.isSuperUser) {
    caps.canAccessFinancials = portalAreasIncludeFinancials(portalAreas);
  }

  return {
    id: user.id,
    email,
    role,
    portalAreas,
    modules,
    ...caps,
  };
}
