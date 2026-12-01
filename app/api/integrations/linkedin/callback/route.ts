import { NextRequest, NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { connectLinkedInCode, equalLinkedInState, getLinkedInConfig } from "@/lib/social-intelligence/linkedin-oauth";
import { classifyLinkedInOAuthFailure } from "@/lib/social-intelligence/linkedin-oauth-errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const COOKIE = "sitguru_linkedin_oauth_state";
const PATH = "/api/integrations/linkedin";
const DESTINATION = "https://www.sitguru.com/admin/growth/social-intelligence?view=social-intelligence";

function finish(status: string) {
  const url = new URL(DESTINATION);
  url.searchParams.set("linkedin", status);
  const response = NextResponse.redirect(url);
  response.cookies.set(COOKIE, "", {
    httpOnly: true, secure: true, sameSite: "lax", path: PATH, maxAge: 0,
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

/** OAuth callback validates founder login, pinned host, and constant-time state. */
export async function GET(request: NextRequest) {
  const identity = await getAdminIdentity();
  if (!identity?.isSuperUser) return NextResponse.json({ error: "SitGuru founder access required." }, { status: 403 });
  try {
    const config = getLinkedInConfig();
    if (request.nextUrl.origin !== new URL(config.redirectUri).origin) return finish("invalid_origin");
  } catch { return finish("setup_required"); }
  const expectedState = request.cookies.get(COOKIE)?.value || "";
  const givenState = request.nextUrl.searchParams.get("state") || "";
  if (!equalLinkedInState(expectedState, givenState)) return finish("invalid_state");
  if (request.nextUrl.searchParams.has("error")) {
    // LinkedIn can deny a scope before consent. Only actual user-cancel errors
    // are labelled "cancelled". No provider descriptions or codes leak to UI.
    return finish(classifyLinkedInOAuthFailure(request.nextUrl.searchParams.get("error")));
  }
  const code = request.nextUrl.searchParams.get("code") || "";
  if (code.length < 4 || code.length > 4096) return finish("invalid_code");
  try {
    await connectLinkedInCode(code);
    return finish("connected");
  } catch {
    // Never expose LinkedIn error bodies, access tokens or authorization codes.
    return finish("authorization_failed");
  }
}
