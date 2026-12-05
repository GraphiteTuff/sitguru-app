import type {Metadata} from "next";
import {notFound} from "next/navigation";
import CreatorPublicPage from "@/components/creators/CreatorPublicPage";
import {COACH_T} from "@/lib/reads/featured-creator";
import {publicCreator} from "@/lib/creators/server";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Coach T Official | SitGuru Creator Network",description:COACH_T.mission,alternates:{canonical:"https://www.sitguru.com"+COACH_T.href}};
export default async function CoachTCreator(){
 const profile=await publicCreator("coach-t").catch(()=>undefined);
 if(profile===null)notFound();
 return <CreatorPublicPage profile={profile||{slug:COACH_T.slug,public_name:COACH_T.displayName,organization:COACH_T.organization,show_name:COACH_T.featureLabel,bio:COACH_T.mission,website:COACH_T.website,avatar_url:COACH_T.avatar,founding:true,active:true}}/>;
}
