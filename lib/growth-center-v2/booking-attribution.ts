import "server-only";
import type { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { recordGuruMatchBookingRequest } from "@/lib/guru-match/booking-attribution";
import { readCampaignTag,campaignMetadata } from "./campaign-tracking";

/** Only called after a booking is successfully inserted for an authenticated parent.
 * Last-touch marketing attribution isn't payment, a referral reward, or booking approval. */
export async function recordCampaignBookingRequest(request:NextRequest,input:{bookingId:string;userId:string;guru:Record<string,unknown>|null}) {
  try {
    const tag=readCampaignTag(key=>request.cookies.get("sitguru_utm_"+key)?.value);
    if (!tag || !tag.campaign) return;
    if (tag.campaign==="guru-match-share") {
      await recordGuruMatchBookingRequest(request,input);
      return;
    }
    const {data:prior,error:readError}=await supabaseAdmin.from("growth_campaign_events")
      .select("id").eq("event_type","booking").eq("booking_id",input.bookingId).limit(1);
    if (readError || prior?.length) return;
    const {data:campaign}=await supabaseAdmin.from("growth_campaigns")
      .select("id,campaign_name").eq("campaign_slug",tag.campaign).limit(1).maybeSingle();
    const {error}=await supabaseAdmin.from("growth_campaign_events").insert({
      campaign_id:campaign?.id || null,campaign_name:campaign?.campaign_name || tag.campaign,
      campaign_slug:tag.campaign,event_type:"booking",source:tag.source,medium:tag.medium,
      booking_id:input.bookingId,user_id:input.userId,
      guru_id:typeof input.guru?.id==="string"?input.guru.id:null,
      metadata:{...campaignMetadata(tag),idempotency_key:"booking:"+input.bookingId,attribution:"last_touch_booking_request",role:"pet_parent"},
    });
    if(error) console.warn("Campaign booking attribution unavailable",error.code);
  } catch { console.warn("Campaign booking attribution unavailable."); }
}
