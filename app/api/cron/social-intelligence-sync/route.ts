import { NextResponse } from "next/server";
import { syncProviderPosts } from "@/lib/social-intelligence/provider-sync";
import { syncOfficialMetaPosts } from "@/lib/social-intelligence/meta-post-sync";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Protected provider snapshot import. Disabled until database and scopes are verified. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const metaEnabled = process.env.META_SOCIAL_SYNC_ENABLED === "true";
  const tiktokEnabled = process.env.SOCIAL_INTELLIGENCE_SYNC_ENABLED === "true";
  const linkedinEnabled = process.env.LINKEDIN_SOCIAL_SYNC_ENABLED === "true";
  if (!metaEnabled && !tiktokEnabled && !linkedinEnabled) {
    return NextResponse.json({ ok: true, enabled: false }, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  // Meta uses the already validated official follower-sync configuration.
  // TikTok remains separate and does not run unless explicitly enabled.
  const meta = metaEnabled ? await syncOfficialMetaPosts({ automated: true }) : null;
  const tiktok = tiktokEnabled ? await Promise.allSettled([syncProviderPosts("tiktok")]) : [];
  const tiktokOutcome = tiktok.map((entry) =>
    entry.status === "fulfilled" ? entry.value : {
      platform: "tiktok", status: "unavailable", posts: 0,
      note: "TikTok post-level API authorization is not yet available.",
    },
  );
  // Never try LinkedIn until the founder has completed OAuth for the pinned
  // official Company Page. This prevents noisy failed calls and wasted quotas.
  const linkedinConnection = linkedinEnabled
    ? await supabaseAdmin.from("growth_social_connections")
      .select("status,token_expires_at,metadata").eq("platform", "linkedin").maybeSingle()
    : null;
  const liRow = linkedinConnection?.data;
  const liMeta = liRow?.metadata as { environment?: string; organization_id?: string } | null | undefined;
  const linkedinAuthorized = linkedinEnabled && !linkedinConnection?.error &&
    liRow?.status === "connected" && liMeta?.environment === "production" &&
    liMeta?.organization_id === "146968607" &&
    Date.parse(liRow.token_expires_at || "") > Date.now() + 5 * 60 * 1000;
  const linkedin = linkedinAuthorized ? await Promise.allSettled([syncProviderPosts("linkedin")]) : [];
  const linkedinOutcome = linkedin.map((entry) =>
    entry.status === "fulfilled" ? entry.value : {
      platform: "linkedin", status: "unavailable", posts: 0,
      note: "LinkedIn organization API sync failed; verify approved access or reconnect.",
    },
  );
  const results = [...(meta?.results || []), ...tiktokOutcome, ...linkedinOutcome];
  return NextResponse.json({ ok: true, enabled: true, results }, {
    headers: { "Cache-Control": "no-store" },
  });
}
