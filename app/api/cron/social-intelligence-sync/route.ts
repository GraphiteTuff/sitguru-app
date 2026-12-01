import { NextResponse } from "next/server";
import { synchronizeAllSocials } from "@/lib/social-intelligence/sync-all";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** One hourly, server-only synchronization for all six official channels. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const results = await synchronizeAllSocials("scheduled");
    return NextResponse.json({ ok: results.errors === 0, ...results }, {
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return NextResponse.json({
      ok: false, error: "SitGuru social sync could not access its operational status storage.",
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
