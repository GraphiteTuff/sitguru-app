import Link from "next/link";
import {requestCreatorSignIn} from "./actions";
export const dynamic="force-dynamic";
export const metadata={title:"Creator sign in | SitGuru",robots:{index:false,follow:false}};
export default async function SignIn({searchParams}:{searchParams:Promise<{result?:string}>}){
 const {result}=await searchParams;
 return <main className="mx-auto max-w-lg space-y-4 px-4 py-8"><header className="rounded-2xl bg-[#102417] p-6"><p className="text-xs font-bold !text-emerald-200">CREATOR NETWORK</p><h1 className="mt-2 text-3xl font-black !text-white">Creator sign in</h1><p className="mt-2 !text-white">Use your invited email to receive a secure sign-in link.</p></header>
 {result&&<p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{result==="sent"?"If this address is invited, check your inbox for a sign-in link.":"We could not complete the request. Please try again later."}</p>}
 <form action={requestCreatorSignIn} className="space-y-4 rounded-xl border bg-white p-5"><label className="block text-sm font-bold">Email address<input name="email" type="email" required maxLength={254} autoComplete="email" className="mt-2 w-full rounded-xl border border-slate-300 p-3"/></label><button className="rounded-full bg-[#166534] px-4 py-2 text-sm font-bold !text-white">Email me a sign-in link</button></form><Link href="/reads/creators" className="text-sm font-bold text-emerald-800">Back to Creator Network</Link></main>;
}
