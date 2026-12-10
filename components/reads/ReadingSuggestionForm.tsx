"use client";
import {useState,useTransition} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {submitReadingSuggestion} from "@/app/reads/suggestion-actions";
export default function ReadingSuggestionForm({format,signedIn,slug,title,source,chooseFormat=false}:{format:"book"|"magazine"|"video"|"podcast";signedIn:boolean;slug?:string;title?:string;source?:"guru"|"pet_parent";chooseFormat?:boolean}){
 const [pending,startTransition]=useTransition(),[message,setMessage]=useState(""),[success,setSuccess]=useState(false);
 const path=usePathname()||"/reads";
 const label=chooseFormat?"favorite read, listen or video":format;
 const field="w-full min-w-0 rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-sm !text-slate-900";
 if(!signedIn)return <div className="rounded-xl bg-white p-4"><p className="text-sm !text-slate-700">Join the conversation. Sign in to recommend a {label} to the pack.</p><Link href={"/login?next="+encodeURIComponent(path)} className="mt-3 inline-flex rounded-full bg-violet-700 px-5 py-2.5 text-sm font-bold !text-white">Sign in to share</Link></div>;
 return <form className="grid min-w-0 gap-3 rounded-xl bg-white p-4" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const data=new FormData(form);startTransition(async()=>{setSuccess(false);setMessage("");try{const result=await submitReadingSuggestion(data);setSuccess(result.ok);setMessage(result.message);if(result.ok)form.reset();}catch{setMessage("Unable to submit. Please try again.");}});}}>
  {chooseFormat?<label className="text-xs font-bold !text-slate-800">Content type<select name="format" defaultValue={format} className={field}><option value="book">Book</option><option value="magazine">Magazine</option><option value="video">Video</option><option value="podcast">Podcast</option></select></label>:<input type="hidden" name="format" value={format}/>} {source&&<input type="hidden" name="source" value={source}/>}{slug&&<input type="hidden" name="slug" value={slug}/>}
  {slug?<p className="text-sm font-bold !text-violet-800">Recommend: {title}</p>:<div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold !text-slate-800">Title<input name="title" required maxLength={200} className={field} placeholder={"Your favorite "+(chooseFormat?"resource":label)}/></label><label className="text-xs font-bold !text-slate-800">{chooseFormat?"Author / publisher / creator":format==="book"?"Author":format==="magazine"?"Publication / publisher":"Creator / show"}<input name="author" maxLength={160} className={field} placeholder="Optional"/></label><label className="text-xs font-bold !text-slate-800 sm:col-span-2">Public source link (optional)<input name="url" type="url" maxLength={2048} className={field} placeholder="https://…"/></label></div>}
  <label className="text-xs font-bold !text-slate-800">Your public display name<input name="name" required maxLength={80} className={field} placeholder="How should we credit you?"/></label>
  <label className="text-xs font-bold !text-slate-800">Why do you recommend it?<textarea name="recommendation" required minLength={10} maxLength={1200} rows={3} className={field} placeholder="What did you enjoy or learn?"/></label>
  <label className="flex items-start gap-2 text-xs leading-5 !text-slate-700"><input type="checkbox" name="consent" value="yes" required className="mt-1 shrink-0"/>I agree that SitGuru may publish my display name and recommendation after review. I will not include private information or copyrighted excerpts.</label>
  <button type="submit" disabled={pending} className="justify-self-start rounded-full bg-violet-700 px-5 py-2.5 text-sm font-bold !text-white disabled:opacity-60">{pending?"Submitting…":"Share my recommendation"}</button>
  {message&&<p role="status" className={"text-sm font-semibold "+(success?"!text-emerald-800":"!text-rose-800")}>{message}</p>}
 </form>;
}
