"use client";
import { useState } from "react";
import { ClipboardCopy, ExternalLink, Save, RefreshCw } from "lucide-react";
import Link from "next/link";
import GuruCardPreview from "./GuruCardPreview";
import type { GuruDirectoryEntry } from "@/lib/guru-match/matching";
import type { GuruSocialGroup } from "@/lib/guru-match/service";
import type { SocialPost, SocialVersion } from "@/lib/guru-match/social-campaign";
import { completeSocialCaption } from "@/lib/guru-match/social-caption";

const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-3 text-sm font-bold text-blue-800 disabled:opacity-50";
const field="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-950";
const primary="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#17634B] px-4 text-sm font-black !text-white disabled:opacity-50";
async function act<T>(body: unknown):Promise<T>{
  const response=await fetch("/api/guru-match/social-campaign",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||"Unable to complete the campaign action.");
  return result as T;
}
export default function GuruSocialPost({guru,role,groups,onPublished}:{guru:GuruDirectoryEntry;role:"admin"|"manager"|"intern";groups:GuruSocialGroup[];onPublished:()=>void}){
  const [post,setPost]=useState<SocialPost|null>(null);
  const [caption,setCaption]=useState("");
  const [version,setVersion]=useState("");
  const [versionName,setVersionName]=useState("");
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState("");
  const [error,setError]=useState("");
  const [groupId,setGroupId]=useState("");
  const [postUrl,setPostUrl]=useState("");
  const [publishOpen,setPublishOpen]=useState(false);
  const [templateOpen,setTemplateOpen]=useState(false);
  const [template,setTemplate]=useState<SocialPost["template"]|null>(null);
  const available=groups.filter(g=>g.channel==="facebook");
  const group=available.find(g=>g.id===groupId);
  async function run(action:()=>Promise<void>){
    setBusy(true);setNote("");setError("");
    try{await action();}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy(false);}
  }
  async function prepare(){
    const {post:loaded}=await act<{post:SocialPost}>({action:"prepare",guruId:guru.id});
    setPost(loaded);setTemplate(loaded.template);setCaption(loaded.versions.find(v=>v.id===loaded.activeVersionId)?.caption||loaded.defaultCaption);
    setVersion(loaded.activeVersionId||"");
  }
  const common=()=>({guruId:guru.id,shareId:post?.shareId,fingerprint:post?.fingerprint,caption});
  function pickVersion(id:string){
    setVersion(id);setCaption(post?.versions.find(v=>v.id===id)?.caption||post?.defaultCaption||"");
  }
  return <section className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-slate-950 sm:p-4" aria-label="Facebook campaign post">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-base font-black text-emerald-950">Meet Your Local Guru · Facebook campaign</h3>
      <p className="mt-1 text-xs text-slate-700">Copy the full caption and its verified share link. Publish manually in groups that permit local promotions.</p></div>
      <button disabled={busy} className={button} type="button" onClick={()=>void run(prepare)}><RefreshCw size={15}/>{post?"Refresh caption":"Prepare Facebook post"}</button>
    </div>
    {error&&<p role="alert" className="mt-2 rounded-lg bg-red-100 p-2 text-sm text-red-900">{error}</p>}
    {note&&<p role="status" className="mt-2 rounded-lg bg-white p-2 text-sm text-emerald-900">{note}</p>}
    {post&&<>
      {!post.personal&&<p className="mt-3 rounded-lg bg-amber-100 p-3 text-sm font-semibold text-amber-950">Discovery card: promotes the local SitGuru marketplace, not a specific bookable Guru. Keep caption claims consistent with this card.</p>}
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="min-w-0"><GuruCardPreview url={post.cardUrl} guruName={post.personal?guru.name:"SitGuru Pet Care"} filename={"sitguru-"+(guru.slug||guru.id)+"-card.png"}/>
          <a href={post.shareUrl} target="_blank" rel="noopener noreferrer" className="mt-3 block break-all text-xs font-bold text-blue-800 underline">{post.shareUrl}</a>
          <a href={post.shareUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-blue-800"><ExternalLink size={14}/> Preview share link</a>
        </div>
        <div className="min-w-0 space-y-2">
          <label className="block text-xs font-bold">Caption version<select className={field+" mt-1"} value={version} onChange={e=>pickVersion(e.target.value)}><option value="">Live default caption</option>{post.versions.map(v=><option key={v.id} value={v.id}>{v.label} · {new Date(v.created_at).toLocaleDateString()}</option>)}</select></label>
          <label className="block text-xs font-bold">Edit caption (share link automatically appended)
            <textarea rows={14} maxLength={2600} className={field+" mt-1 font-normal leading-relaxed"} value={caption} onChange={e=>setCaption(e.target.value)}/>
          </label>
          <button className={primary+" w-full"} disabled={busy} type="button" onClick={()=>void run(async()=>{
            const pending=act<{caption:string}>({action:"copy",...common()});
            if(typeof ClipboardItem!=="undefined"&&navigator.clipboard?.write){
              await navigator.clipboard.write([new ClipboardItem({"text/plain":pending.then(r=>new Blob([r.caption],{type:"text/plain"}))})]);
            }else{const result=await pending;await navigator.clipboard.writeText(result.caption);}
            setNote("Complete Facebook post copied. Paste into your chosen group.");
          })}><ClipboardCopy size={17}/> Copy complete Facebook post</button>
          <details className="rounded-lg bg-white p-2"><summary className="cursor-pointer text-xs font-bold text-blue-900">Manual copy / full post preview</summary><textarea aria-label="Full post including link" readOnly rows={9} className={field+" mt-2"} value={completeSocialCaption(caption,post.shareUrl)} onFocus={e=>e.currentTarget.select()}/></details>
          <div className="flex gap-2"><input aria-label="Custom version name" placeholder="e.g. Holiday spotlight" maxLength={100} className={field} value={versionName} onChange={e=>setVersionName(e.target.value)}/>
            <button className={button+" shrink-0"} disabled={busy} type="button" onClick={()=>void run(async()=>{
              const result=await act<{version:SocialVersion}>({action:"save",...common(),label:versionName});
              setPost(old=>old?{...old,versions:[result.version,...old.versions]}:old);setVersion(result.version.id);setVersionName("");setNote("Custom caption saved for the team.");
            })}><Save size={15}/> Save version</button></div>
          <button className={button} type="button" disabled={busy} onClick={()=>void run(async()=>{await act({action:"reset",...common()});pickVersion("");setNote("Shared caption reset to the live default.");})}>Reset to default</button>
        </div>
      </div>
      <div className="mt-4 border-t border-emerald-200 pt-3">
        <div className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 text-xs font-bold">Choose a local Facebook group<select value={groupId} onChange={e=>setGroupId(e.target.value)} className={field+" mt-1"}><option value="">Select saved group</option>{available.map(g=><option key={g.id} value={g.id}>{g.city}, {g.state} · {g.name}</option>)}</select></label>
        {group&&<a href={group.group_url} className={button} target="_blank" rel="noopener noreferrer">Open group <ExternalLink size={15}/></a>}
        <a href={"https://www.facebook.com/search/groups/?q="+encodeURIComponent(guru.city+" "+guru.state+" community pet owners")} target="_blank" rel="noopener noreferrer" className={button}>Find local groups</a>
        <button className={primary} type="button" onClick={()=>setPublishOpen(v=>!v)}>Record published post</button></div>
        {publishOpen&&<div className="mt-2 space-y-2 rounded-xl border border-emerald-200 bg-white p-3">
          <p className="text-xs text-slate-700">After manually posting, paste the actual group post permalink. This records the publisher and destination, not an automated Facebook publication.</p>
          <label className="block text-xs font-bold">Facebook group post URL<input className={field+" mt-1"} type="url" value={postUrl} onChange={e=>setPostUrl(e.target.value)} placeholder="https://www.facebook.com/groups/.../posts/..."/></label>
          <button disabled={busy||!groupId||!postUrl} className={primary} type="button" onClick={()=>void run(async()=>{await act({action:"publish",...common(),groupId,postUrl});setPostUrl("");setPublishOpen(false);setNote("Published post recorded.");onPublished();})}>Save publication</button>
        </div>}
      </div>
      {role!=="intern"&&<div className="mt-3 flex flex-wrap gap-2">
        <Link href={"/manager/assignments?"+new URLSearchParams({create:"true",market:guru.city+", "+guru.state})} className={button}>Assign outreach</Link>
        <button className={button} type="button" onClick={()=>setTemplateOpen(x=>!x)}>Manage shared caption template</button>
      </div>}
      {templateOpen&&template&&role!=="intern"&&<div className="mt-2 space-y-2 rounded-xl border border-emerald-200 bg-white p-3">
        <p className="text-xs text-slate-700">Changes apply to all live defaults. Use placeholders {"{name}"}, {"{city}"}, and {"{state}"} for personal posts; discovery copy may use city and state only.</p>
        <label className="block text-xs font-bold">Personal opening<textarea className={field+" mt-1"} rows={3} maxLength={500} value={template.opening} onChange={e=>setTemplate({...template,opening:e.target.value})}/></label>
        <label className="block text-xs font-bold">Discovery opening<textarea className={field+" mt-1"} rows={3} maxLength={500} value={template.discovery} onChange={e=>setTemplate({...template,discovery:e.target.value})}/></label>
        {role==="admin"&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={template.hashtags} onChange={e=>setTemplate({...template,hashtags:e.target.checked})}/> Include generated hashtags</label>}
        <button className={primary} disabled={busy} type="button" onClick={()=>void run(async()=>{await act({action:"template",...template});await prepare();setNote("Shared template updated.");})}>Save shared template</button>
      </div>}
    </>}
  </section>;
}
