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
  if (!process.env.LINKEDIN_ORGANIZATION_ID || !process.env.LINKEDIN_ACCESS_TOKEN) {
    return NextResponse.json({ error: "LinkedIn organization API authorization is not configured. Connect a LinkedIn Developer app with approved r_organization_social access." }, { status: 503 });
  }
  try {
    const result = await syncProviderPosts("linkedin");
    return NextResponse.json({ result }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.warn("LinkedIn organization import unavailable", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "LinkedIn could not import posts. Verify organization authorization and API access." }, { status: 502 });
  }
}
