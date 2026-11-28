import { NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
export { FINANCE_ROLES, isFinanceRole } from "@/lib/admin/finance-roles";

export type FinanceAdminIdentity = {
  id: string;
  email: string;
  role: string;
};

export async function getFinanceAdminIdentity(): Promise<FinanceAdminIdentity | null> {
  const identity = await getAdminIdentity();
  return identity?.canAccessFinancials
    ? { id: identity.id, email: identity.email, role: identity.role }
    : null;
}

type FinanceApiOk = {
  identity: FinanceAdminIdentity;
  response: null;
};

type FinanceApiDenied = {
  identity: null;
  response: NextResponse;
};

export async function requireFinanceAdminApi(): Promise<
  FinanceApiOk | FinanceApiDenied
> {
  const identity = await getFinanceAdminIdentity();

  if (!identity) {
    return {
      identity: null,
      response: NextResponse.json(
        { error: "Finance admin access required." },
        { status: 403 },
      ),
    };
  }

  return {
    identity,
    response: null,
  };
}

export async function requireFinanceAdminRedirect(
  loginPath = "/admin/login",
): Promise<FinanceApiOk | FinanceApiDenied> {
  const identity = await getFinanceAdminIdentity();

  if (!identity) {
    return {
      identity: null,
      response: NextResponse.redirect(loginPath),
    };
  }

  return {
    identity,
    response: null,
  };
}
