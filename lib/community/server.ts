import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { resolveAdminIdentityForUser } from "@/lib/admin/identity";
import { internshipActorKind } from "@/lib/internship/manager-access";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import type { Staff } from "./policy";
export { db };
export function requireOk(
  value: unknown,
  message = "Unavailable",
): asserts value {
  if (!value) throw Error(message);
}
export async function session(req: Request) {
  if (req.method === "POST")
    requireOk(
      req.headers.get("origin") === new URL(req.url).origin &&
        req.headers.get("content-type")?.includes("application/json"),
    );
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  requireOk(user);
  return user;
}
export async function staff(user: User): Promise<Staff> {
  requireOk(!user.banned_until || Date.parse(user.banned_until) < Date.now());
  const identity = await resolveAdminIdentityForUser(user);
  const kind = internshipActorKind({
    role: identity?.role,
    isSuperUser: identity?.isSuperUser,
  });
  if (kind === "manager" || kind === "supervisor") {
    requireOk(identity?.canAccessAdmin);
    return kind;
  }
  const { data } = await db
    .from("internship_interns")
    .select("id")
    .eq("user_id", user.id)
    .eq("portal_enabled", true)
    .eq("status", "active")
    .limit(1);
  requireOk(data?.length);
  return "intern";
}
export async function member(id: string) {
  const { data, error } = await db
    .from("community_sms_directory")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
export async function canNotify(id: string | null | undefined, phone: string) {
  if (!id || process.env.TWILIO_MESSAGING_SERVICE_SID !== process.env.COMMUNITY_SMS_SERVICE_SID) return false;
  const row = await member(id).catch(() => null);
  return live() && Boolean(row?.service && row.phone === phone);
}
export function live(promo = false) {
  return (
    process.env.COMMUNITY_SMS_ENABLED === "true" &&
    (!promo || process.env.COMMUNITY_PROMO_ENABLED === "true") &&
    Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.COMMUNITY_SMS_SERVICE_SID &&
      process.env.COMMUNITY_SMS_ORIGIN,
    )
  );
}
export function denied() {
  return Response.json(
    {
      error:
        "Unavailable. Check access, consent and delivery settings, then refresh.",
    },
    { status: 403 },
  );
}
