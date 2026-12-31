"use client";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { campaignQuery, campaignMetadata, campaignVisitSignature, campaignCookieEntries, isCampaignLandingPath } from "@/lib/growth-center-v2/campaign-tracking";
import { WAVE_TAG } from "@/lib/creators/affiliate-model";
import { trackEvent } from "@/lib/analytics/track";

/** Track only tagged public landings, once per tag/path per browser tab.
 * Cookie persistence is independent of analytics delivery. */
export default function CampaignLandingTracker() {
  const pathname = usePathname();
  const search = useSearchParams();
  const seen = useRef(new Set<string>());
  const query = search?.toString() || "";
  useEffect(() => {
    if (!pathname || !isCampaignLandingPath(pathname)) return;
    const explicit = campaignQuery(new URLSearchParams(query));
    const cookie = (key:string) => document.cookie.split('; ').find(part=>part.startsWith('sitguru_utm_'+key+'='))?.split('=').slice(1).join('=');
    const wave = cookie('source')===WAVE_TAG.source && cookie('campaign')===WAVE_TAG.campaign;
    const tag = explicit || (wave?WAVE_TAG:null);
    if (!tag || /^\/reads\/creators\/(studio|sign-in)(?:\/|$)/.test(pathname)) return;
    if(explicit) for (const cookie of campaignCookieEntries(tag)) {
      document.cookie = cookie.name+"="+encodeURIComponent(cookie.value)+"; Path=/; Max-Age="+cookie.maxAge+"; SameSite=Lax"+(window.location.protocol==="https:"?"; Secure":"");
    }
    const signature = campaignVisitSignature(pathname,tag);
    if (seen.current.has(signature)) return;
    seen.current.add(signature);
    const key = "sitguru_campaign_visit:"+signature;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key,"1"); } catch { /* blocked session storage */ }
    void trackEvent({eventName:"campaign_landing_page_view",eventType:"page",source:tag.source,pagePath:pathname,metadata:campaignMetadata(tag)});
  },[pathname,query]);
  return null;
}
