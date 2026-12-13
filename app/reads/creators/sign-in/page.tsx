import Link from "next/link";
import {redirect} from "next/navigation";
import {creatorAccess} from "@/lib/creators/server";
import {ChevronDown,LifeBuoy,Mail,MessageCircle,ShieldCheck} from "lucide-react";
import {requestCreatorSignIn} from "./actions";

export const dynamic="force-dynamic";
export const metadata={title:"Creator sign in | SitGuru",robots:{index:false,follow:false}};

export default async function SignIn({searchParams}:{searchParams:Promise<{result?:string}>}){
 const {result}=await searchParams;
 const access=await creatorAccess().catch(()=>null);
 if(access)redirect("/reads/creators/studio");
 const supportEmail="mailto:support@sitguru.com?subject="+encodeURIComponent("SitGuru Creator sign-in help")+"&body="+encodeURIComponent("Hi SitGuru team,\n\nI need help accessing my Creator Command Center.\n\nMy creator name:\nEmail used for my creator invitation:\nWhat I need help with:\n\nThank you!");
 return (
  <main className="mx-auto w-full min-w-0 max-w-lg space-y-4 px-4 py-8">
   <header className="on-dark-surface rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-800 to-indigo-900 p-6 shadow-lg">
    <p className="text-xs font-bold tracking-wider !text-emerald-200">SITGURU CREATOR NETWORK</p>
    <h1 className="mt-2 text-3xl font-black !text-white">Welcome, creators</h1>
    <p className="mt-2 !text-white">Sign in with your invited email to access your private Creator Command Center.</p>
   </header>
   {result&&<p role="status" className={"rounded-xl border p-4 text-sm leading-6 "+(result==="sent"?"border-emerald-200 bg-emerald-50 !text-emerald-900":"border-amber-200 bg-amber-50 !text-amber-900")}>{result==="sent"?"If this address is invited, check your inbox for a secure sign-in link. If you cannot find it, open the help guide below.":result==="invalid"?"Please enter a valid email address and try again.":"We could not complete the request. Please try again or open the help guide below."}</p>}
   <form action={requestCreatorSignIn} aria-labelledby="creator-sign-in-title" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
    <h2 id="creator-sign-in-title" className="text-xl font-extrabold !text-slate-900">Creator sign in</h2>
    <label className="block text-sm font-bold !text-slate-900">
     Email address
     <input name="email" type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="Enter your invited email" className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white p-3 text-base !text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600"/>
    </label>
    <button className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#166534] px-4 py-3 text-sm font-bold !text-white sm:w-auto"><Mail className="h-4 w-4 shrink-0" aria-hidden="true"/>Email me a sign-in link</button>
    <p className="flex items-center gap-2 text-xs leading-5 !text-slate-600"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true"/>No password to remember. Sign in securely through your email.</p>
   </form>
   <details open={result!==undefined&&result!=="sent"} className="group rounded-2xl border border-emerald-200 bg-white shadow-sm">
    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl p-4 focus-visible:outline-2 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
     <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 !text-emerald-800"><LifeBuoy className="h-5 w-5" aria-hidden="true"/></span>
     <span className="min-w-0 flex-1"><span className="block text-base font-extrabold !text-emerald-900">Need help signing in?</span><span className="mt-0.5 block text-xs !text-slate-600">Get step-by-step help or contact our team.</span></span>
     <ChevronDown className="h-5 w-5 shrink-0 !text-emerald-800 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true"/>
    </summary>
    <div className="space-y-4 border-t border-emerald-100 px-4 pb-5 pt-4 sm:px-5">
     <h2 className="text-base font-extrabold !text-slate-900">Getting into your Creator Command Center</h2>
     <ol className="space-y-3">
      {["Enter the email address you provided to the SitGuru Creator Network.","Tap Email me a sign-in link. Open the secure link in your email.","If prompted, activate your workspace. You can then access your Creator Command Center."].map((step,i)=><li key={step} className="flex items-start gap-3 text-sm leading-6 !text-slate-700"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-100 text-xs font-bold !text-emerald-900">{i+1}</span><span>{step}</span></li>)}
     </ol>
     <div className="space-y-3 rounded-xl bg-slate-50 p-4">
      <div><h3 className="text-sm font-bold !text-slate-900">Forgot which email to use?</h3><p className="mt-1 text-sm leading-6 !text-slate-700">Use the address you gave us when you joined. If you&apos;re unsure, contact the SitGuru team so we can help you identify your invitation.</p></div>
      <div><h3 className="text-sm font-bold !text-slate-900">Didn&apos;t receive the link?</h3><p className="mt-1 text-sm leading-6 !text-slate-700">Check your spam or junk folder and make sure your email is entered correctly. If needed, wait a moment and request another link.</p></div>
      <div><h3 className="text-sm font-bold !text-slate-900">Link expired or won&apos;t open?</h3><p className="mt-1 text-sm leading-6 !text-slate-700">Request a new sign-in link above and use the most recent email.</p></div>
     </div>
     <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
      <h3 className="flex items-center gap-2 text-sm font-extrabold !text-violet-900"><MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true"/>Still need a hand?</h3>
      <p className="mt-2 text-sm leading-6 !text-slate-700">Our SitGuru team is here to help you access your creator workspace.</p>
      <div className="mt-3 flex flex-wrap gap-2">
       <a href={supportEmail} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#166534] px-4 py-2 text-sm font-bold !text-white"><Mail className="h-4 w-4 shrink-0" aria-hidden="true"/>Email creator support</a>
       <Link href="/contact?source=creator-sign-in-help" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-violet-200 bg-white px-4 py-2 text-sm font-bold !text-violet-900">Contact SitGuru</Link>
      </div>
      <p className="mt-3 break-words text-xs leading-5 !text-slate-600">support@sitguru.com · Never share your password or secure sign-in link.</p>
     </div>
    </div>
   </details>
   <Link href="/reads/creators" className="inline-flex min-h-11 items-center text-sm font-bold !text-emerald-800">← Back to Creator Network</Link>
  </main>
 );
}
