import { NextRequest, NextResponse } from "next/server";
import { resolveSocialIntelligenceViewer } from "@/lib/social-intelligence/access";
import { syncProviderPosts } from "@/lib/social-intelligence/provider-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/** Owner-authorized LinkedIn Company Page import; no personal feed access. */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const viewer = await resolveSocialIntelligenceViewer(request);
  if (!viewer.ok) return NextResponse.json({ error: viewer.error }, { status: viewer.status });
  if (viewer.internId !== null) {
    return NextResponse.json({ error: "Manager or Admin access required." }, { status: 403 });
  }
  if (!process.env.LINKEDIN_ORGANIZATION_ID) {
    return NextResponse.json({ error: "SitGuru LinkedIn Company Page ID is not configured." }, { status: 503 });
  }
  try {
    const result = await syncProviderPosts("linkedin");
    return NextResponse.json({ result }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    const reconnect = /not been authorized|expired|Missing LinkedIn integration|not available in staging/i.test(reason);
    // Do not expose provider exceptions, authorization codes or tokens.
    console.warn("LinkedIn organization import unavailable", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: reconnect
      ? "Connect or reauthorize the SitGuru LinkedIn Company Page before syncing."
      : "LinkedIn could not import posts. Check approved Community Management access." }, { status: reconnect ? 409 : 502 });
  }
}
