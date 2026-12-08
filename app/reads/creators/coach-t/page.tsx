import {creatorShareMetadata} from "@/lib/creators/share-metadata";
import {notFound} from "next/navigation";
import CreatorPublicPage from "@/components/creators/CreatorPublicPage";
import {COACH_T} from "@/lib/reads/featured-creator";
import {publicCreator} from "@/lib/creators/server";
export const dynamic="force-dynamic";
export const metadata=creatorShareMetadata(COACH_T.slug,COACH_T.displayName,COACH_T.mission);
export default async function CoachTCreator(){
 const profile=await publicCreator("coach-t").catch(()=>undefined);
 if(profile===null)notFound();
 return <CreatorPublicPage profile={profile||{slug:COACH_T.slug,public_name:COACH_T.displayName,organization:COACH_T.organization,show_name:COACH_T.featureLabel,bio:COACH_T.mission,website:COACH_T.website,avatar_url:COACH_T.avatar,founding:true,active:true}}/>;
}
