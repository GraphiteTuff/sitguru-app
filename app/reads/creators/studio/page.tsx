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
 if(!access)return <main className="mx-auto max-w-2xl space-y-4 px-4 py-8"><header className="rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-800 to-indigo-900 p-6 shadow-lg"><p className="text-xs font-bold !text-emerald-200">SITGURU CREATOR NETWORK</p><h1 className="mt-2 text-3xl font-black !text-white">Welcome, creators</h1><p className="mt-2 !text-white">Sign in with your invited email address to access your private workspace.</p></header><Link className={button} href="/reads/creators/sign-in">Creator sign in</Link><p className="text-sm text-slate-600">If your invitation has not been registered, contact the SitGuru team. This workspace is separate from pet care accounts.</p></main>;
 const {profile:p,user}=access;
 if(p.owner_user_id!==user.id)return <main className="mx-auto max-w-2xl space-y-4 p-6"><h1 className="text-2xl font-black">Activate your Creator Command Center</h1><p>{p.public_name} · {p.organization}</p><form action={activateCreator} className="space-y-4 rounded-xl border bg-white p-5"><label className="flex gap-2 text-sm"><input name="confirm" type="checkbox" value="yes" required/>I confirm this is my creator partnership and I want to activate this workspace.</label><button className={button}>Activate workspace</button></form></main>;
 return <CreatorWorkspace profile={p} result={result} initialKind={initialKind}/>;
}
