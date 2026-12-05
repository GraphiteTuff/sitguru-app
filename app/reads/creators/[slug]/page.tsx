import {notFound} from "next/navigation";
import CreatorPublicPage from "@/components/creators/CreatorPublicPage";
import {publicCreator} from "@/lib/creators/server";
export const dynamic="force-dynamic";
export default async function CreatorPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const profile=await publicCreator(slug);if(!profile)notFound();
 return <CreatorPublicPage profile={profile}/>;
}
