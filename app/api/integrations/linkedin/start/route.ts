import { NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { getLinkedInConfig, makeLinkedInAuthorizeUrl, makeLinkedInState } from "@/lib/social-intelligence/linkedin-oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const COOKIE = "sitguru_linkedin_oauth_state";
const PATH = "/api/integrations/linkedin";
const DESTINATION = "https://www.sitguru.com/admin/growth/social-intelligence?view=social-intelligence";
function setupRedirect(status: string) {
  const url = new URL(DESTINATION);
  url.searchParams.set("linkedin", status);
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
/** Founder-only OAuth initiation. No tokens or provider secrets are returned to the client. */
export async function GET() {
  const identity = await getAdminIdentity();
  if (!identity?.isSuperUser) return NextResponse.json({ error: "SitGuru founder access required." }, { status: 403 });
  let config: ReturnType<typeof getLinkedInConfig>;
  try { config = getLinkedInConfig(); }
  catch { return setupRedirect("setup_required"); }
  const state = makeLinkedInState();
  const response = NextResponse.redirect(makeLinkedInAuthorizeUrl(config, state));
  response.cookies.set(COOKIE, state, {
    httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: PATH,
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
