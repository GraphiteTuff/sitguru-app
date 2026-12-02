import "server-only";

import { createSupabaseAdminClient, getBearerToken } from "@/lib/supabase/admin";
import { resolveAdminIdentityForUser } from "./identity";

export async function requireAdminUser(request: Request) {
  const accessToken = getBearerToken(request);

  if (!accessToken) {
    throw new Error("Missing authorization token.");
  }

  const supabaseAdminClient = createSupabaseAdminClient();

  const {
    data: { user },
    error: userError,
  } = await supabaseAdminClient.auth.getUser(accessToken);

  if (userError || !user) {
    throw new Error("Unable to verify your account.");
  }

  const identity = await resolveAdminIdentityForUser(user);
  if (!identity || !(identity.role === "admin" || identity.isSuperUser)) {
    throw new Error("Admin access required.");
  }

  return {
    supabaseAdmin: supabaseAdminClient,
    adminUser: user,
    adminProfile: { id: identity.id, role: identity.role, account_status: "active" },
  };
}
