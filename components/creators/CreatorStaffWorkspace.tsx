import "server-only";
import Link from "next/link";
import {notFound} from "next/navigation";
import CreatorWorkspace from "./CreatorWorkspace";
import {requireReadsPortal} from "@/lib/reads/portal-access";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
import {validCreatorSlug,type CreatorProfile} from "@/lib/creators/model";

export default async function CreatorStaffWorkspace({portal,params}:{portal:"admin"|"manager";params:Promise<{slug:string}>}){
 const access=await requireReadsPortal(portal);
 if(!access.ok)return access.ui;
 if(!access.identity.canManagePartnerships)notFound();
 const {slug}=await params;
 if(!validCreatorSlug(slug))notFound();
 const {data,error}=await db.from("creator_network_profiles")
  .select("slug,public_name,organization,show_name,bio,website,avatar_url,founding,active,owner_email,owner_user_id")
  .eq("slug",slug).maybeSingle();
 if(error)return <main className="mx-auto max-w-3xl space-y-3 p-6"><p role="alert" className="rounded-xl bg-rose-50 p-4 !text-rose-900">Creator workspace data is temporarily unavailable.</p><Link href={"/"+portal+"/creators#partners"}>Back to creator partners</Link></main>;
 if(!data)notFound();
 const p=data as CreatorProfile&{owner_email:string;owner_user_id:string|null};
 return <CreatorWorkspace profile={p} staff={{portal,email:p.owner_email,activated:!!p.owner_user_id}}/>;
}
