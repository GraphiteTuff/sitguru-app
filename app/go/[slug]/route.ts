import { WAVE_CAMPAIGN } from "@/lib/creators/affiliate-model";
import { activeWaveCampaign } from "@/lib/creators/affiliate-server";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { campaignQuery,campaignMetadata,campaignCookieEntries,automatedCampaignVisit } from "@/lib/growth-center-v2/campaign-tracking";

export const dynamic = "force-dynamic";

function asText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function withUtm(destination: string, campaign: Record<string, unknown>) {
  try {
    const url = new URL(destination,"https://www.sitguru.com");
    if (url.protocol !== "https:") return "https://www.sitguru.com";
    const source = asText(campaign.utm_source) || asText(campaign.channel) || "social";
    const medium = asText(campaign.utm_medium) || "social";
    const slug = asText(campaign.utm_campaign) || asText(campaign.campaign_slug);
    if (!url.searchParams.get("utm_source")) url.searchParams.set("utm_source", source);
    if (!url.searchParams.get("utm_medium")) url.searchParams.set("utm_medium", medium);
    if (slug && !url.searchParams.get("utm_campaign")) {
      url.searchParams.set("utm_campaign", slug);
    }
    const content=asText(campaign.utm_content);
    if (content && !url.searchParams.get("utm_content")) url.searchParams.set("utm_content",content);
    return url.toString();
  } catch {
    return "https://www.sitguru.com";
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> | { slug: string } },
) {
  const resolved = await context.params;
  const slug = decodeURIComponent(asText(resolved?.slug));
  const fallback = new URL("/", request.nextUrl.origin);

  if (slug === WAVE_CAMPAIGN && !await activeWaveCampaign()) {
    return NextResponse.redirect(fallback);
  }
  if (!slug) {
    return NextResponse.redirect(fallback);
  }

  const { data } = await supabaseAdmin
    .from("growth_campaigns")
    .select(
      "id,campaign_name,campaign_slug,channel,source,medium,utm_source,utm_medium,utm_campaign,utm_content,destination_url,status",
    )
    .eq("campaign_slug", slug)
    .limit(1)
    .maybeSingle();

  if (!data) {
    return NextResponse.redirect(fallback);
  }

  const destination = withUtm(asText(data.destination_url) || fallback.toString(),data);
  const tag=campaignQuery(new URL(destination,fallback).searchParams);
  const automated=automatedCampaignVisit(request.headers);
  if (!automated) {
    try {
      await supabaseAdmin.from("growth_campaign_events").insert({
        campaign_id:data.id,campaign_name:data.campaign_name,campaign_slug:tag?.campaign || data.campaign_slug,
        event_type:"click",source:tag?.source || data.utm_source || data.channel || "social",
        medium:tag?.medium || data.utm_medium || "social",
        metadata:{...(tag ? campaignMetadata(tag) : {}),via:"growth_go"},
      });
    } catch { console.warn("Growth campaign click log skipped."); }
  }
  const response=NextResponse.redirect(destination,307);
  response.headers.set("Cache-Control","private, no-store");
  const target=new URL(destination,fallback);
  if (!automated && tag && target.protocol==="https:" && ["sitguru.com","www.sitguru.com"].includes(target.hostname)) {
    for (const cookie of campaignCookieEntries(tag)) response.cookies.set({...cookie,path:"/",sameSite:"lax",secure:true,httpOnly:false});
  }
  return response;
}