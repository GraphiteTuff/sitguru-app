import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

async function getAccount() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user?.email && user.email_confirmed_at ? { id: user.id, email: user.email, normalized: user.email.trim().toLowerCase() } : null;
}

export async function GET() {
  try {
    const account = await getAccount();
    if (!account) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });
    const { data, error } = await supabaseAdmin.from("email_update_subscribers")
      .select("status").eq("email_normalized", account.normalized).maybeSingle();
    if (error) throw error;
    return NextResponse.json({ ok: true, subscribed: data?.status === "subscribed" }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to read email preferences." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const account = await getAccount();
    if (!account) return NextResponse.json({ ok: false, error: "Please sign in." }, { status: 401 });
    if (!req.headers.get("content-type")?.includes("application/json") ||
        (req.headers.get("origin") && req.headers.get("origin") !== new URL(req.url).origin)) {
      return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
    }
    const body = await req.json().catch(() => null);
    if (typeof body?.subscribed !== "boolean") return NextResponse.json({ ok: false, error: "Choose a valid email preference." }, { status: 400 });
    const subscribed = body.subscribed;
    const now = new Date().toISOString();
    const { data: existing, error: lookupError } = await supabaseAdmin.from("email_update_subscribers")
      .select("id, unsubscribe_token").eq("email_normalized", account.normalized).maybeSingle();
    if (lookupError) throw lookupError;
    if (subscribed || existing?.id) {
      const update = {
        status: subscribed ? "subscribed" : "unsubscribed",
        user_id: account.id,
        updated_at: now,
        ...(subscribed ? { subscribed_at: now, unsubscribed_at: null, source: "my_account" } : { unsubscribed_at: now }),
      };
      const { error } = existing?.id
        ? await supabaseAdmin.from("email_update_subscribers").update(update).eq("id", existing.id)
        : await supabaseAdmin.from("email_update_subscribers").insert({
          ...update, email: account.email, email_normalized: account.normalized, unsubscribe_token: randomBytes(24).toString("hex"),
        });
      if (error) throw error;
    }
    const { error: profileError } = await supabaseAdmin.from("profiles")
      .update({ marketing_notifications: subscribed }).eq("id", account.id);
    if (profileError) {
      // Subscriber list is the delivery source. Do not claim the list write failed.
      console.warn("Email preference profile mirror failed:", profileError.code);
    }
    return NextResponse.json({ ok: true, subscribed });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to update email preferences." }, { status: 503 });
  }
}
