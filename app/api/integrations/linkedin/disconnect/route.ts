import { NextRequest, NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Owner-only token revocation within SitGuru. Revoking on LinkedIn is separate. */
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin)
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const identity = await getAdminIdentity();
  if (!identity?.isSuperUser) return NextResponse.json({ error: "Founder access required." }, { status: 403 });
  const { error } = await supabaseAdmin.from("growth_social_connections").update({
    status: "not_configured", token_ciphertext: null, token_expires_at: null,
    scopes: [], error_message: null, updated_at: new Date().toISOString(),
  }).eq("platform", "linkedin");
  if (error) return NextResponse.json({ error: "Could not disconnect LinkedIn." }, { status: 500 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
