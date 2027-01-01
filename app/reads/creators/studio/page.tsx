import {redirect} from "next/navigation";
import Link from "next/link";
import CreatorWorkspace from "@/components/creators/CreatorWorkspace";
import {creatorAccess} from "@/lib/creators/server";
import {CREATOR_KINDS,type CreatorKind} from "@/lib/creators/model";
import {activateCreator} from "../actions";
export const dynamic="force-dynamic";
export const metadata={title:"Creator Command Center | SitGuru",robots:{index:false,follow:false}};
const button="inline-flex rounded-full bg-[#166534] px-4 py-2 text-sm font-bold !text-white";
export default async function CreatorStudio({searchParams}:{searchParams:Promise<{result?:string;kind?:string}>}){
 const {result,kind}=await searchParams;const initialKind=(typeof kind==="string"&&Object.hasOwn(CREATOR_KINDS,kind)?kind:"episode") as CreatorKind;const access=await creatorAccess().catch(()=>null);
 if(!access)redirect("/reads/creators/sign-in");
 const {profile:p,user}=access;
 if(p.owner_user_id!==user.id)return <main className="mx-auto max-w-2xl space-y-4 p-6"><h1 className="text-2xl font-black">Activate your Creator Command Center</h1><p>{p.public_name} · {p.organization}</p><form action={activateCreator} className="space-y-4 rounded-xl border bg-white p-5"><label className="flex gap-2 text-sm"><input name="confirm" type="checkbox" value="yes" required/>I confirm this is my creator partnership and I want to activate this workspace.</label><button className={button}>Activate workspace</button></form></main>;
 return <><div className="mx-auto flex max-w-7xl flex-wrap justify-end gap-2 px-4 py-2"><Link href="/social-studio" className="rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-bold !text-indigo-800">Social Studio</Link><Link href="/account/settings" className="rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-bold !text-emerald-800">Account settings</Link></div><CreatorWorkspace profile={p} result={result} initialKind={initialKind}/></>;
}
