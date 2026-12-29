import { NextRequest, NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { OFFICIAL_LINKEDIN_ENTITY_ID } from "@/lib/social-intelligence/company-analytics";
import { linkedinReviewEnabled, validReviewerAuthorization, escapeReview as e, reviewMetric as metric, REVIEW_ORIGIN } from "@/lib/social-intelligence/linkedin-review-guard";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" };
type Row = Record<string, unknown>;
function html(body: string, status = 200) {
  return new NextResponse('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SitGuru Social Intelligence · LinkedIn Review</title><style>body{margin:0;background:#f1f5f9;color:#122740;font:15px system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:28px}header{padding:28px;border-radius:18px;background:linear-gradient(110deg,#103a55,#145b43);color:white}h1{margin:8px 0;font-size:28px}h2{margin:0 0 12px;font-size:19px}p{line-height:1.55}section,article{margin-top:18px;background:white;border:1px solid #d9e4ec;border-radius:15px;padding:20px}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}dl div{padding:12px;background:#eef6fc;border-radius:10px}dt{font-size:12px;color:#425b70}dd{margin:5px 0;font-weight:bold;font-size:19px}a,button{color:#0a66c2}button,.button{display:inline-block;border:0;background:#0a66c2;color:white;padding:12px 16px;border-radius:9px;text-decoration:none;font-weight:bold;cursor:pointer}form{display:inline-block;margin-left:8px}.tag{font-size:12px;font-weight:bold;color:#bdeedb;letter-spacing:.09em;text-transform:uppercase}.note{color:#52677d;font-size:13px}a{overflow-wrap:anywhere}</style></head><body><main>' + body + '</main></body></html>', { status, headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
}
function item(label: string, value: string) {
  return "<div><dt>" + e(label) + "</dt><dd>" + e(value) + "</dd></div>";
}
function safePostUrl(value: unknown) {
  return typeof value === "string" && /^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:(share|ugcPost):\d+\/$/.test(value) ? value : "";
}
export async function GET(request: NextRequest) {
  if (!linkedinReviewEnabled() || request.nextUrl.origin !== REVIEW_ORIGIN) return new NextResponse(null, { status: 404, headers });
  const reviewer = validReviewerAuthorization(request.headers.get("authorization"));
  // The separately signed-in founder may operate the demo. Review credentials alone never grant access to other app routes.
  const founder = !reviewer && Boolean((await getAdminIdentity().catch(() => null))?.isSuperUser);
  if (!reviewer && !founder) return new NextResponse("LinkedIn reviewer sign-in required.", { status: 401, headers: { ...headers, "WWW-Authenticate": 'Basic realm="SitGuru LinkedIn Review", charset="UTF-8"' } });
  const [connection, follower, publications, sync] = await Promise.all([
    supabaseAdmin.from("growth_social_connections").select("status,metadata,last_synced_at,scopes").eq("platform","linkedin").maybeSingle(),
    supabaseAdmin.from("social_platform_metrics").select("current_followers,updated_at").eq("platform","linkedin").eq("entity_id",OFFICIAL_LINKEDIN_ENTITY_ID).maybeSingle(),
    supabaseAdmin.from("growth_social_publications").select("id,title,permalink,published_at").eq("platform","linkedin").eq("source","linkedin_posts_api").order("published_at",{ascending:false}).limit(50),
    supabaseAdmin.from("growth_social_auto_sync_status").select("status,posts,metric_snapshots,last_success_at,note").eq("platform","linkedin").maybeSingle(),
  ]);
  if ([connection,follower,publications,sync].some(r=>r.error)) return html("<h1>Review data unavailable</h1><p>Staging records could not be read.</p>",503);
  const connectionValid = connection.data?.status === "connected" && connection.data.metadata?.environment === "staging" && connection.data.metadata?.organization_id === "146968607";
  const posts = connectionValid ? publications.data || [] : [];
  const ids = posts.map(post=>post.id);
  let latest = new Map<string,Row>();
  if (ids.length) {
    const { data, error } = await supabaseAdmin.from("growth_social_post_metrics").select("publication_id,captured_at,likes,comments,shares,impressions,unique_impressions,provider_clicks,engagement_rate").eq("source","linkedin_share_statistics_api").in("publication_id",ids).order("captured_at",{ascending:false}).limit(250);
    if (error) return html("<h1>Review metrics unavailable</h1><p>Staging metrics could not be read.</p>",503);
    for (const m of data || []) if (!latest.has(String(m.publication_id))) latest.set(String(m.publication_id),m);
  }
  const widgets = item("Company page","SitGuru") + item("Followers",metric(connectionValid ? follower.data?.current_followers : null)) + item("Imported posts",String(posts.length)) + item("Posts with metrics",String(latest.size));
  const postCards = posts.map(post=>{
    const m=latest.get(String(post.id))||{}, href=safePostUrl(post.permalink);
    const fields=[["Impressions",m.impressions],["Unique impressions",m.unique_impressions],["LinkedIn clicks",m.provider_clicks],["Reactions",m.likes],["Comments",m.comments],["Shares",m.shares],["Engagement rate",m.engagement_rate]];
    return '<article><h2>'+e(post.title)+'</h2><p class="note">Published '+e(post.published_at)+'</p>'+(href?'<a href="'+e(href)+'" rel="noopener noreferrer" target="_blank">View LinkedIn post</a>':'')+'<dl>'+fields.map(([label,value])=>item(String(label),metric(value)+(label==="Engagement rate"&&value!=null?"%":""))).join("")+'</dl><p class="note">Verified provider snapshot: '+e(m.captured_at||"Not yet returned")+'</p></article>';
  }).join("");
  const controls=founder?'<section><h2>Founder-only development test</h2><p>Authorize the pinned company page and request the approved development reporting permissions, then run a manual sync. Read-only review credentials cannot perform these actions.</p><a class="button" href="/api/integrations/linkedin/start">Authorize LinkedIn</a><form method="post" action="/api/integrations/linkedin/review-sync"><button>Sync LinkedIn data</button></form></section>':'';
  return html('<header><div class="tag">SitGuru · isolated LinkedIn review</div><h1>Social Intelligence</h1><p>Company page analytics for authorized SitGuru personnel. Real LinkedIn Development Tier data only; no marketplace member information.</p></header><section><h2>Official LinkedIn Company Page</h2><p>Connection: '+(connectionValid?"Authorized in staging":"Not authorized")+'</p><p class="note">Last successful sync: '+e(connectionValid?sync.data?.last_success_at||"Not yet synced":"Not yet synced")+'</p><dl>'+widgets+'</dl><p class="note">'+e(connectionValid?sync.data?.note||"Waiting for verified metrics.":"Founder authorization is required.")+'</p></section>'+controls+'<section><h2>Published company posts and organic performance</h2><p class="note">Unavailable metrics are not zeros. Impressions, platform clicks and engagement are not SitGuru conversions.</p>'+(postCards||'<p>No posts have been imported in staging yet.</p>')+'</section>');
}
