import "server-only";
import type {NextRequest} from "next/server";
import {supabaseAdmin} from "@/lib/supabase/admin";
import {findApprovedShare,isCode} from "./service";

/** Best-effort reporting for an authenticated, successfully created booking request.
 * Never changes booking eligibility, pricing, referral awards, or payment status. */
export async function recordGuruMatchBookingRequest(request:NextRequest, input:{bookingId:string;userId:string;guru:Record<string,unknown>|null}){
  const code=request.cookies.get("sitguru_utm_content")?.value||"";
  if(request.cookies.get("sitguru_utm_campaign")?.value!=="guru-match-share"||!isCode(code)||!input.guru)return;
  try{
    const share=await findApprovedShare(code);
    if(!share)return;
    const guruId=String(input.guru.id||"");
    const city=String(input.guru.service_city||input.guru.city||"").trim().toLowerCase();
    const state=String(input.guru.service_state||input.guru.state||"").trim().toUpperCase();
    if(share.promotionType==="guru"?share.guru_id!==guruId:share.city.toLowerCase()!==city||share.state!==state)return;
    const {error}=await supabaseAdmin.from("growth_campaign_events").insert({
      campaign_slug:"guru-match-share",campaign_name:"Guru Match & Share",event_type:"booking",
      source:share.channel,medium:"social",booking_id:input.bookingId,user_id:input.userId,guru_id:guruId,
      metadata:{utm_content:code,attribution:"last_touch_booking_request"},
    });
    if(error)console.warn("Guru Match booking attribution unavailable",error.code);
  }catch{console.warn("Guru Match booking attribution unavailable.");}
}
