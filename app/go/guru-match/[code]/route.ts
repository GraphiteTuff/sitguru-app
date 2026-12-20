import {isDeliveryChannel,deliveryEventSource} from "@/lib/social-cards/delivery";
import { NextRequest,NextResponse } from "next/server";
import { findApprovedShare,logPublicShareEvent } from "@/lib/guru-match/service";

export const dynamic="force-dynamic";
export async function GET(request:NextRequest,{params}:{params:Promise<{code:string}>}){
  const {code}=await params;
  const share=await findApprovedShare(code);
  if(!share)return NextResponse.redirect(new URL("/find-care","https://www.sitguru.com"),307);
  const inquiry=request.nextUrl.searchParams.get("intent")==="inquiry";
  const requestedChannel=request.nextUrl.searchParams.get("via")||"";
  const channel=isDeliveryChannel(requestedChannel)||requestedChannel==="qr"||requestedChannel==="other"?requestedChannel:share.channel;
  const agent=request.headers.get("user-agent")||"";
  const crawler=/bot|crawler|spider|facebookexternalhit|facebot|whatsapp|discord|pinterest|linkedin|slack|telegram|preview|curl|wget/i.test(agent);
  const prefetch=Boolean(request.headers.get("next-router-prefetch")||request.headers.get("purpose")==="prefetch");
  if(!crawler&&!prefetch)await logPublicShareEvent(share.id,inquiry?"inquiry_click":"profile_click",deliveryEventSource(channel));
  const community=share.promotionType==="community";
  const destination=community
    ?new URL("/find-care","https://www.sitguru.com")
    :new URL(`/guru/${encodeURIComponent(share.guru.slug)}`,"https://www.sitguru.com");
  if(community){
    destination.searchParams.set("city",share.city);
    destination.searchParams.set("state",share.state);
  }
  destination.searchParams.set("utm_source",channel);
  destination.searchParams.set("utm_medium",channel==="email"?"email":channel==="sms"?"sms":channel==="qr"?"qr":"social");
  destination.searchParams.set("utm_campaign","guru-match-share");
  destination.searchParams.set("utm_content",share.code);
  if(inquiry&&!community)destination.searchParams.set("sitguru_intent","booking");
  const response=NextResponse.redirect(destination,307);
  response.headers.set("Cache-Control","private, no-store");
  // Preserve campaign attribution across the same-site profile -> signup flow.
  // These are public campaign values, not a visitor identifier or referral award.
  if(!crawler&&!prefetch&&!request.cookies.get("sitguru_referral_code")?.value&&!request.cookies.get("sitguru_ambassador_code")?.value){
    const opts={path:"/",sameSite:"lax" as const,secure:true,httpOnly:false,maxAge:7*86400};
    for(const key of ["source","medium","campaign","content"]){
      const value=destination.searchParams.get("utm_"+key);
      if(value)response.cookies.set("sitguru_utm_"+key,value,opts);
    }
  }
  return response;
}
