import { NextRequest, NextResponse } from "next/server";
import { mobileCorsHeaders, resolveRequestUser } from "@/lib/supabase/request-auth";
import { creatorAccessForUser, creatorMetrics } from "@/lib/creators/server";
import { loadAffiliateCampaign } from "@/lib/creators/affiliate-server";
import { creatorVisitUrl, SITE } from "@/lib/creators/model";
import { WAVE_LINK } from "@/lib/creators/affiliate-model";
import { loadPartnerPerformance, ownedPartner } from "@/lib/partners/performance";

export const dynamic = "force-dynamic";

function headers(req: Request) {
  return {
    ...mobileCorsHeaders(req),
    "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Requested-With, Idempotency-Key, X-SitGuru-Client, X-SitGuru-Platform",
    "Cache-Control": "private, no-store",
  };
}
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {status: 204, headers: headers(req)});
}
function json(req: Request, payload: unknown, status = 200) {
  return NextResponse.json(payload, {status, headers: headers(req)});
}

// No client-supplied partner ID, creator slug, or staff impersonation.
export async function GET(req: NextRequest) {
  const identity = await resolveRequestUser(req);
  if (!identity || identity.authSource !== "bearer") return json(req, {error:"Sign in required."}, 401);
  const user = identity.user;
  try {
    const [creator, partner] = await Promise.all([creatorAccessForUser(user), ownedPartner(user.id)]);
    const creatorDashboard = creator && creator.profile.owner_user_id === user.id ? await (async () => {
      const p = creator.profile;
      const [metrics, affiliate] = await Promise.all([creatorMetrics(p.slug), p.slug === "coach-t" ? loadAffiliateCampaign(p.slug) : Promise.resolve(null)]);
      return {
        kind: "creator",
        name: p.public_name,
        organization: p.organization,
        dashboardUrl: SITE + "/reads/creators/studio",
        shareUrl: creatorVisitUrl(p.slug),
        metricPeriod: "Last 30 days · followers all-time",
        metrics: [
          {label:"Profile views",value:metrics.views},
          {label:"Recorded plays",value:metrics.plays},
          {label:"Listing clicks",value:metrics.outbound},
          {label:"SitGuru visits",value:metrics.visits},
          {label:"Followers",value:metrics.follows},
        ],
        affiliate: affiliate ? {
          status: affiliate.campaign.active ? "Active" : affiliate.campaign.activated_at ? "Paused" : "Awaiting activation",
          registrations: affiliate.summary.registrations,
          approvedCents: affiliate.summary.approved,
          paidCents: affiliate.summary.paid,
          shareUrl: affiliate.campaign.active ? WAVE_LINK : null,
        } : null,
        campaignNote: p.slug === "coach-t" && !affiliate ? "Campaign information temporarily unavailable." : null,
      };
    })() : null;
    const partnerDashboard = partner ? await (async () => {
      const performance = await loadPartnerPerformance(partner);
      const safeValue = (value:number) => performance.warnings.length ? null : value;
      return {
        kind: "partner",
        name: partner.business_name || "SitGuru Partner",
        dashboardUrl: SITE + "/partners/dashboard",
        shareUrl: partner.slug && performance.codeVerified ? SITE + "/p/" + encodeURIComponent(partner.slug) + "?utm_source=partner_website&utm_medium=website&utm_campaign=partner_referral" : null,
        metricPeriod: "Since Reset · rewards lifetime",
        metrics: [
          {label:"Tracked visits",value:safeValue(performance.linkVisits)},
          {label:"QR scans",value:safeValue(performance.qrScans)},
          {label:"Signups",value:safeValue(performance.signupCount)},
          {label:"Bookings",value:safeValue(performance.bookingCount)},
          {label:"Active campaigns",value:safeValue(performance.activeCampaignCount)},
          {label:"Rewards awaiting review (USD)",value:safeValue(performance.pendingAmount)},
        ],
      };
    })() : null;
    return json(req, {dashboards:[creatorDashboard, partnerDashboard].filter(Boolean),
      activationRequired: Boolean(creator && !creator.profile.owner_user_id)});
  } catch {
    return json(req, {error:"Command Center temporarily unavailable."}, 503);
  }
}
