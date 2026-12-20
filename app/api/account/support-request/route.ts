import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/admin";
import { parseAccountRequest } from "@/lib/account/support-request";

export const dynamic = "force-dynamic";

/** A verified self-service request, not authorization to change or delete an account. */
export async function POST(request: Request) {
  let auth: Awaited<ReturnType<typeof requireAuthenticatedUser>>;
  try {
    auth = await requireAuthenticatedUser(request);
  } catch {
    return NextResponse.json({ error: "Sign in again before submitting a request." }, { status: 401 });
  }
  const { user, supabaseAdmin } = auth;
  const payload = parseAccountRequest(await request.json().catch(() => null));
  if (!payload) {
    return NextResponse.json({ error: "Review and confirm your request before submitting." }, { status: 400 });
  }
  if (!user.email || !user.email_confirmed_at) {
    return NextResponse.json({ error: "Verify your account email before requesting an account change, or contact support@sitguru.com." }, { status: 403 });
  }
  const subject = `Account request: ${payload.title}`;
  const accountNote = `Authenticated account ID: ${user.id}`;
  // Do not apply role, visibility, access, billing, or deletion changes from a support form.
  // Staff review bookings, payouts, linked roles and required records first.
  const recent = await supabaseAdmin.from("support_intake_cases")
    .select("intake_number,status")
    .eq("sender_email", user.email)
    .eq("subject", subject)
    .eq("source", "account_settings")
    .eq("notes", accountNote)
    .in("status", ["new", "in_review", "waiting_response"])
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (recent.error) {
    return NextResponse.json({ error: "Unable to check your requests. Please try again or contact support." }, { status: 503 });
  }
  if (recent.data?.intake_number) {
    return NextResponse.json({ ok: true, reference: recent.data.intake_number, existing: true });
  }
  const reference = `SUP-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${randomUUID().slice(0, 8)}`;
  const { error } = await supabaseAdmin.from("support_intake_cases").insert({
    intake_number: reference,
    source: "account_settings",
    support_email: "support@sitguru.com",
    sender_name: typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.slice(0, 120) : user.email,
    sender_email: user.email,
    subject,
    message_body: `Verified self-service request from SitGuru Account Settings. Review linked roles, active bookings, outstanding payouts and required records before taking any action.\n\nMember notes: ${payload.reason || "None provided."}`,
    notes: accountNote,
    case_type: "general_support",
    priority: "normal",
    status: "new",
    financial_action: "none",
    financial_amount: 0,
    financial_impact: 0,
    refund_requested: false,
    refund_amount: 0,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("Account support request could not be saved:", error.code);
    return NextResponse.json({ error: "Your request was not saved. Please try again or contact support@sitguru.com." }, { status: 503 });
  }
  return NextResponse.json({ ok: true, reference });
}
