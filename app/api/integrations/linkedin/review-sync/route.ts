import { NextRequest, NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { syncProviderPosts } from "@/lib/social-intelligence/provider-sync";
import { linkedinReviewEnabled, REVIEW_ORIGIN, REVIEW_URL } from "@/lib/social-intelligence/linkedin-review-guard";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
function finish(status: string) {
  const url = new URL(REVIEW_URL);
  url.searchParams.set("sync", status);
  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
export async function POST(request: NextRequest) {
  if (!linkedinReviewEnabled()) return new NextResponse(null, { status: 404 });
  if (request.nextUrl.origin !== REVIEW_ORIGIN || request.headers.get("origin") !== REVIEW_ORIGIN) return new NextResponse(null, { status: 403 });
  const identity = await getAdminIdentity();
  if (!identity?.isSuperUser) return new NextResponse(null, { status: 403 });
  const checkedAt = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from("growth_social_auto_sync_status").select("last_attempt_at").eq("platform", "linkedin").maybeSingle();
  if (error) return finish("unavailable");
  if (data?.last_attempt_at && Date.now() - Date.parse(data.last_attempt_at) < 5 * 60 * 1000) return finish("recent");
  const start = await supabaseAdmin.from("growth_social_auto_sync_status").upsert({ platform: "linkedin", status: "partial", note: "Staging LinkedIn founder verification in progress.", last_attempt_at: checkedAt, updated_at: checkedAt }, { onConflict: "platform" });
  if (start.error) return finish("unavailable");
  try {
    const result = await syncProviderPosts("linkedin");
    const status = result.status === "imported" && result.followerRefreshed && result.analyticsComplete ? "synced" : "partial";
    await supabaseAdmin.from("growth_social_auto_sync_status").upsert({
      platform: "linkedin", status, note: result.note, posts: result.posts, metric_snapshots: result.metricSnapshots,
      last_attempt_at: checkedAt, last_success_at: checkedAt, updated_at: new Date().toISOString(),
    }, { onConflict: "platform" });
    return finish(status);
  } catch {
    await supabaseAdmin.from("growth_social_auto_sync_status").upsert({ platform: "linkedin", status: "error", note: "LinkedIn access or import unavailable. Reauthorize in staging if needed.", last_attempt_at: checkedAt, updated_at: new Date().toISOString() }, { onConflict: "platform" });
    return finish("error");
  }
}
