"use client";

import { useCallback, useState, type FormEvent } from "react";
import Link from "next/link";
import TurnstileWidget from "@/components/TurnstileWidget";
import {PODCAST_RECRUITMENT_TOPICS,getPodcastRecruitmentTopic} from "@/lib/reads/podcast-recruitment-topics";

const field="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900";
export default function PodcastPartnerForm({initialTopic,referralCode=""}:{initialTopic?:string;referralCode?:string}={}) {
  const [token,setToken]=useState("");
  const [reset,setReset]=useState(0);
  const [busy,setBusy]=useState(false);
  const [success,setSuccess]=useState(false);
  const [error,setError]=useState("");
  const expire=useCallback(()=>setToken(""),[]);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const get=(name:string)=>String(data.get(name)||"").trim();
    const topic=getPodcastRecruitmentTopic(get("topic"));
    for(const name of ["rss","episode"]){
      if(!get(name))continue;
      try{const url=new URL(get(name));if(url.protocol!=="https:"||url.username||url.password)throw Error();}
      catch{setError("Use a public HTTPS link for your RSS feed and episode.");return;}
    }
    if(!get("rss")&&!get("episode")){setError("Add a public RSS feed or a starter episode link.");return;}
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/reads/partner",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        name:get("name"),email:get("email"),organization:get("show"),work_title:get("show"),partner_type:"podcast",
        description:get("bio"),topics:topic?[topic.label]:[],interested_partnership:true,interested_social:true,
        message:["Podcast topic: "+(topic?.label||"Other / not selected"),"Public podcast RSS: "+(get("rss")||"Not supplied"),"Starter episode: "+(get("episode")||"Not supplied"),"Source: On the Mic / creator submission"].join("\n"),
        permission_agreed:data.get("permission")==="on",privacy_acknowledged:data.get("privacy")==="on",turnstileToken:token,referral_code:referralCode
      })});
      const body=await response.json().catch(()=>({}));
      if(!response.ok||!body.ok)throw Error(body.error||"Unable to send your podcast. Please try again.");
      setSuccess(true);
    }catch(e){setError(e instanceof Error?e.message:"Submission failed.");}
    finally{setBusy(false);setToken("");setReset(n=>n+1);}
  }
  if(success)return <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6"><h2 className="text-xl font-black text-emerald-950">Thanks for sharing your show!</h2><p className="mt-2 text-sm text-slate-700">Your podcast was submitted for editorial review. Our team will contact you before publishing.</p><Link href="/reads/podcasts" className="mt-4 inline-block font-bold text-emerald-800">Back to Reads &amp; Listens →</Link></div>;
  return <form onSubmit={submit} className="space-y-4 rounded-2xl border border-violet-200 bg-white p-5 shadow-sm sm:p-7">
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-bold text-slate-700">Creator name<input className={field} name="name" required maxLength={150}/></label>
      <label className="text-sm font-bold text-slate-700">Email (private)<input className={field} name="email" type="email" required maxLength={254}/></label>
    </div>
    <label className="block text-sm font-bold text-slate-700">Podcast name<input className={field} name="show" required maxLength={200}/></label>
    <label className="block text-sm font-bold text-slate-700">Podcast topic<select className={field+" bg-white"} name="topic" defaultValue={getPodcastRecruitmentTopic(initialTopic)?.slug||""}><option value="">Other / choose a topic</option>{PODCAST_RECRUITMENT_TOPICS.map(topic=><option key={topic.slug} value={topic.slug}>{topic.label}</option>)}</select><span className="mt-1 block text-xs font-normal text-slate-600">Choose the best fit for your show. Our team will review it before publication.</span></label>
    <label className="block text-sm font-bold text-slate-700">Public podcast RSS feed URL<input className={field} name="rss" type="url" maxLength={2000} placeholder="https://yourpodcast.com/feed.xml"/><span className="mt-1 block text-xs font-normal text-slate-600">Only share a public feed. Do not submit private subscriber feeds or passwords.</span></label>
    <label className="block text-sm font-bold text-slate-700">Starter episode link<input className={field} name="episode" type="url" maxLength={2000} placeholder="https://…"/></label>
    <label className="block text-sm font-bold text-slate-700">Tell us about your show<textarea className={field} name="bio" rows={3} maxLength={500}/></label>
    <label className="flex gap-2 text-sm text-slate-700"><input name="permission" type="checkbox" required className="mt-1"/>I own or have permission to share the submitted show and authorize SitGuru to feature approved public episodes and artwork.</label>
    <label className="flex gap-2 text-sm text-slate-700"><input name="privacy" type="checkbox" required className="mt-1"/>I acknowledge SitGuru’s privacy practices for partnership inquiries.</label>
    <TurnstileWidget onVerify={setToken} onExpire={expire} resetKey={reset} action="reads_partner"/>
    <p className="text-xs text-slate-600">Your feed will be reviewed by the SitGuru team. Automated synchronization is not enabled by this submission.</p>
    {error&&<p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
    <button disabled={busy} className="rounded-full bg-violet-700 px-5 py-3 text-sm font-bold !text-white disabled:opacity-60" type="submit">{busy?"Submitting…":"Submit podcast for review"}</button>
  </form>;
}
