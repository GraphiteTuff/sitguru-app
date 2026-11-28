import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { FinanceAdminIdentity } from "@/lib/admin/financials/access";
import { resolveAdminIdentityForUser, type AdminIdentity } from "./identity";

export { ADMIN_ROLES, isAdminRole, isSuperUserRole, resolveAdminIdentityForUser } from "./identity";
export type { AdminIdentity } from "./identity";

/**
 * Resolve a signed-in admin identity.
 * Never invents a default "admin" role when no profile / HQ assignment exists.
 */
export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  return resolveAdminIdentityForUser(user);
}

type AdminApiOk = {
  identity: AdminIdentity;
  response: null;
};

type AdminApiDenied = {
  identity: null;
  response: NextResponse;
};

export async function requireAdminApi(): Promise<AdminApiOk | AdminApiDenied> {
  const identity = await getAdminIdentity();

  if (!identity?.canAccessAdmin) {
    return {
      identity: null,
      response: NextResponse.json(
        { error: "Admin access required." },
        { status: 403 },
      ),
    };
  }

  return {
    identity,
    response: null,
  };
}

export async function requireFinanceCapableAdminApi(): Promise<
  | {
      identity: FinanceAdminIdentity & { canAccessFinancials: true };
      response: null;
    }
  | AdminApiDenied
> {
  const identity = await getAdminIdentity();

  if (!identity?.canAccessAdmin || !identity.canAccessFinancials) {
    return {
      identity: null,
      response: NextResponse.json(
        { error: "Finance admin access required." },
        { status: 403 },
      ),
    };
  }

  return {
    identity: {
      id: identity.id,
      email: identity.email,
      role: identity.role,
      canAccessFinancials: true,
    },
    response: null,
  };
}
