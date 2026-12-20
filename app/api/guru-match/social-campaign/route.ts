import { communityJson,readCommunityJson } from "@/lib/community-studio/api-access";
import { guruMatchActor } from "@/lib/guru-match/service";
import { socialCampaignAction,loadSocialReport } from "@/lib/guru-match/social-campaign";
export const dynamic="force-dynamic";
export async function GET(request:Request){
  try{
    const actor=await guruMatchActor(request);
    if(!actor.canModerate)return communityJson(request,{error:"Manager or Admin access required."},403);
    return communityJson(request,{report:await loadSocialReport({id:actor.user.id,isSuperUser:actor.isSuperUser},new URL(request.url).searchParams.get("period")||"week")});
  }catch(error){return communityJson(request,{error:error instanceof Error?error.message:"Reporting unavailable."},403);}
}
export async function POST(request:Request){
  try{
    const actor=await guruMatchActor(request,true);
    const input=await readCommunityJson(request,16384);
    if(!input||typeof input!=="object"||Array.isArray(input))return communityJson(request,{error:"Invalid request."},400);
    return communityJson(request,await socialCampaignAction(actor,input));
  }catch(error){return communityJson(request,{error:error instanceof Error?error.message:"Campaign request failed."},400);}
}
