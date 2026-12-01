import { NextRequest, NextResponse } from "next/server";
import { resolveSocialIntelligenceViewer } from "@/lib/social-intelligence/access";
import { synchronizeAllSocials } from "@/lib/social-intelligence/sync-all";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/** Owner/manager action. Interns can view reporting but cannot trigger provider sync. */
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const viewer = await resolveSocialIntelligenceViewer(request);
  if (!viewer.ok) return NextResponse.json({ error: viewer.error }, { status: viewer.status });
  if (viewer.internId !== null) {
    return NextResponse.json({ error: "Manager or Admin access required." }, { status: 403 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await synchronizeAllSocials("manual")) }, {
      headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return NextResponse.json({
      error: "SitGuru social synchronization is temporarily unavailable. Existing verified posts were preserved.",
    }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
