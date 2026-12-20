"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Camera, Heart, Lock, Play, Plus, Trash2, X, ChevronLeft, ChevronRight } from "lucide-react";
import { extension, formats, isVideo, type Choice, type Memory, type Report } from "@/lib/media/parent-gallery";
import { editItem, fetchFile, loadGallery, removeItem, saveFile, setPortrait } from "@/lib/media/parent-gallery-client";
import type { ProfilePet } from "./CustomerProfileView";

const primary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-4 font-bold !text-white disabled:opacity-50";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 font-bold !text-slate-900 disabled:opacity-50";
const field = "w-full rounded-xl border border-slate-300 bg-white p-3 !text-slate-950";

function Tile({url,video,alt}:{url:string;video:boolean;alt:string}) {
  const style = "absolute inset-0 size-full object-cover";
  if (!url) return <span>Unavailable</span>;
  return video ? <>
    <video muted playsInline preload="metadata" src={url+"#t=0.1"} className={style} />
    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-1 text-xs !text-white"><Play size={13}/>Video</span>
  </> : <img loading="lazy" src={url} className={style} alt={alt}/>;
}

function Preview({file}:{file:File}) {
  const image = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const element = image.current || video.current;
    if (!element) return;
    const src = URL.createObjectURL(file);
    element.src = src + (video.current ? "#t=0.1" : "");
    return ()=>URL.revokeObjectURL(src);
  },[file]);
  const style = "absolute inset-0 size-full object-cover";
  return file.type.startsWith("video/") ? <>
    <video ref={video} muted playsInline preload="metadata" className={style} />
    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-1 text-xs !text-white"><Play size={13}/>Video</span>
  </> : <img ref={image} className={style} alt={file.name}/>;
}

export default function ParentGallery({owner,pets,onPortrait}:{
  owner:string; pets:ProfilePet[]; onPortrait:(id:string,url:string)=>void;
}) {
  const [items,setItems] = useState<Memory[]>([]);
  const [pet,setPet] = useState("");
  const [target,setTarget] = useState("");
  const [filter,setFilter] = useState("All");
  const [files,setFiles] = useState<File[]>([]);
  const [caption,setCaption] = useState("");
  const [choices,setChoices] = useState<Choice[]>([]);
  const [reports,setReports] = useState<Report[]>([]);
  const [sourceError,setSourceError] = useState("");
  const [busy,setBusy] = useState("");
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const [active,setActive] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  const start = useRef(0);
  const version = useRef(0);
  const name = (id:string)=>pets.find(p=>p.id===id)?.name || "Pet";
  const refresh = useCallback(async ()=>{
    const current = ++version.current;
    try {
      const data = await loadGallery(owner);
      if (current===version.current) setItems(data);
    } catch {
      if (current===version.current) setError("Could not load your gallery. Refresh to try again.");
    } finally { if (current===version.current) setLoading(false); }
  },[owner]);

  useEffect(()=>{
    const initial = window.setTimeout(refresh, 0);
    if (location.hash==="#pet-gallery") document.getElementById("pet-gallery")?.scrollIntoView();
    const timer = setInterval(refresh,50*60*1000);
    return ()=>{version.current++;window.clearTimeout(initial);clearInterval(timer);};
  },[refresh]);

  useEffect(()=>{
    const controller = new AbortController();
    fetch("/api/parent-gallery",{signal:controller.signal,cache:"no-store"})
      .then(async r=>{
        if (!r.ok) throw Error();
        const data = await r.json();
        setChoices(data.choices);
        setReports(data.reports);
        if (data.reportError) setSourceError("PawReports are currently unavailable.");
      }).catch(()=>{if (!controller.signal.aborted) setSourceError("PawReports and Guru sharing are currently unavailable.");});
    return ()=>controller.abort();
  },[owner]);

  const visible = items.filter(i=>(!pet || i.pet_id===pet) && (filter==="All" ||
    (filter==="Favorites" ? i.favorite : isVideo(i.path)===(filter==="Videos"))));
  const item = items.find(i=>i.id===active);
  const recipients = choices.filter(c=>c.pet===item?.pet_id);
  const close = ()=>{
    modal.current?.close();
    setActive("");setFiles([]);setCaption("");setError("");
  };
  function show(id:string) {
    setActive(id);setError("");setTarget(pet || pets[0]?.id || "");
    modal.current?.showModal();
  }
  function step(n:number) {
    const index = visible.findIndex(i=>i.id===active);
    if (visible.length) setActive(visible[(index+n+visible.length)%visible.length].id);
  }
  function add(list:FileList|null) {
    try {
      const next = Array.from(list || []);
      if (next.length+files.length>10) throw Error("Choose up to 10 items per upload.");
      next.forEach(extension);
      setFiles([...files,...next]);setError("");
    } catch (e) {setError(e instanceof Error ? e.message : "Check the selected files.");}
  }
  async function run(label:string,task:()=>Promise<void>) {
    if (busy) return;
    setError("");setBusy(label);
    try { await task(); }
    catch {setError("Could not finish. Check your connection and try again. Completed uploads are saved.");}
    finally {setBusy("");}
  }
  async function upload() {
    try {
      for (const [index,file] of files.entries()) {
        setBusy("Uploading "+(index+1)+" of "+files.length);
        await saveFile(owner,target,file,caption.trim());
        setFiles(old=>old.slice(1));
      }
      setPet(target);setFilter("All");close();
    } finally {await refresh();}
  }
  function patch(changes:Parameters<typeof editItem>[1]) {
    if (item) void run("Saving…",async ()=>{
      await editItem(item,changes);
      setItems(old=>old.map(i=>i.id===item.id ? {...i,...changes}:i));
    });
  }
  const status = <p role="status" className="break-words text-sm font-semibold">{busy || error}</p>;
  return <section id="pet-gallery" className="scroll-mt-24 space-y-4 rounded-3xl border border-emerald-100 bg-white p-4 !text-slate-950 shadow-sm sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-2xl font-black">Pet Gallery</h2>
        <p className="flex items-center gap-1 text-sm font-semibold !text-emerald-800"><Lock size={15}/> Private unless you share an item</p>
      </div>
      {pets.length>0 && <button type="button" className={primary} disabled={!!busy} onClick={()=>show("upload")}><Plus/>Add photos or videos</button>}
    </div>
    {!pets.length ? <a href="/customer/dashboard#new-pet-passport" className={button}>Add a pet to start your gallery</a> : <>
      <div className="flex flex-wrap gap-2">
        {[{id:"",name:"All pets",photo:""},...pets].map(p=><button type="button" key={p.id} aria-pressed={pet===p.id}
          className={pet===p.id ? primary:button} onClick={()=>setPet(p.id)}>
          {p.photo && <img alt="" src={p.photo} className="size-8 rounded-full object-cover"/>}{p.name}
        </button>)}
      </div>
      <div className="flex flex-wrap gap-x-4 border-b border-slate-200">
        {["All","Photos","Videos","Favorites"].map(f=><button type="button" key={f} aria-pressed={f===filter}
          className={"min-h-11 border-b-2 font-bold "+(filter===f?"border-emerald-700 !text-emerald-800":"border-transparent !text-slate-700")}
          onClick={()=>setFilter(f)}>{f}</button>)}
      </div>
      {!active && status}
      {loading ? <p>Loading gallery…</p> : !visible.length && !error ? <p>{items.length ? "No matching memories yet." : "Save a first photo or video to start your pet’s album."}</p>:null}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map((i,index)=>{
          const month = (d:string)=>new Date(d).toLocaleDateString(undefined,{month:"long",year:"numeric"});
          return <div key={i.id} className="contents">
            {(!index || month(i.created_at)!==month(visible[index-1].created_at)) && <h3 className="col-span-full pt-2 font-bold">{month(i.created_at)}</h3>}
            <button type="button" className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100" disabled={!!busy}
              aria-label={"View "+name(i.pet_id)+" "+(isVideo(i.path)?"video":"photo")+" "+i.caption} onClick={()=>show(i.id)}>
              <Tile url={i.url} video={isVideo(i.path)} alt={name(i.pet_id)}/>
              {i.favorite && <Heart className="absolute right-2 top-2 fill-rose-500 text-white"/>}
              {i.shared_booking && <span className="absolute left-2 top-2 rounded-full bg-black/80 px-2 text-xs !text-white">Shared</span>}
            </button>
          </div>;
        })}
      </div>
      {sourceError && <p className="text-sm">{sourceError}</p>}
      {reports.length>0 && <details>
        <summary className="cursor-pointer py-3 font-bold">Save from PawReport</summary>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {reports.filter(r=>pets.some(p=>p.id===r.pet) && (!pet || r.pet===pet)).map(r=><button type="button" key={r.id}
            className="font-bold" disabled={!!busy} onClick={()=>void run("Preparing…",async ()=>{
              const file = await fetchFile(r.url);
              show("upload");setTarget(r.pet);setFiles([file]);setCaption("PawReport · "+new Date(r.date).toLocaleDateString());
            })}>
            <div className="relative aspect-square overflow-hidden rounded-xl"><Tile url={r.url} video={isVideo(r.url)} alt={name(r.pet)}/></div>
            Add · {name(r.pet)} · {new Date(r.date).toLocaleDateString()}
          </button>)}
        </div>
      </details>}
    </>}
    <dialog ref={modal} aria-label={item?"View pet memory":"Add photos or videos"}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[96vw] max-w-xl overflow-y-auto rounded-3xl bg-white p-4 !text-slate-950 shadow-xl backdrop:bg-black/70"
      onCancel={e=>{e.preventDefault();if (!busy) close();}}
      onKeyDown={e=>{
        if (busy || !item || (e.target as HTMLElement).closest("video,select,input")) return;
        if (e.key==="ArrowLeft") step(-1);
        if (e.key==="ArrowRight") step(1);
      }}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xl font-black">{item ? name(item.pet_id) : "Add photos or videos"}</h3>
        <button type="button" className={button} aria-label="Close" disabled={!!busy} onClick={close}><X/></button>
      </div>
      {active==="upload" && <fieldset className="min-w-0 space-y-3" disabled={!!busy}>
        <label className="block font-bold">Choose a pet
          <select className={field} value={target} onChange={e=>setTarget(e.target.value)}>
            {pets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-2">
          {files.map((file,i)=><button type="button" key={i} aria-label={"Remove "+file.name}
            className="relative aspect-square overflow-hidden rounded-xl" onClick={()=>setFiles(files.filter((_,j)=>i!==j))}>
            <Preview file={file}/><X className="absolute right-1 top-1 rounded-full bg-white"/>
          </button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className={button+" cursor-pointer focus-within:ring-2"}><Plus/>Photo library
            <input className="sr-only" type="file" multiple accept={Object.keys(formats).join(",")} onChange={e=>{add(e.target.files);e.target.value="";}}/>
          </label>
          <label className={button+" cursor-pointer focus-within:ring-2"}><Camera/>Camera
            <input className="sr-only" type="file" capture="environment" accept="image/*,video/*" onChange={e=>{add(e.target.files);e.target.value="";}}/>
          </label>
        </div>
        <p className="text-sm">Up to 10 items. JPG, PNG or WebP up to 5 MB each. MP4, MOV or WebM up to 30 MB each.</p>
        <input className={field} placeholder="Add a caption" aria-label="Caption for this batch" maxLength={180} value={caption} onChange={e=>setCaption(e.target.value)}/>
        <p className="flex items-center gap-2 text-sm"><Lock size={16}/>Private to you</p>
        <button type="button" className={primary+" w-full"} disabled={!files.length || !target || !!busy} onClick={()=>void run("Uploading…",upload)}>
          Upload {files.length} {files.length===1?"item":"items"}
        </button>
      </fieldset>}
      {item && <fieldset disabled={!!busy} className="min-w-0 space-y-3">
        <div className="rounded-2xl bg-black" onTouchStart={e=>{start.current=e.touches[0].clientX;}}
          onTouchEnd={e=>{
            const dx=e.changedTouches[0].clientX-start.current;
            if (Math.abs(dx)>70 && !busy && !(e.target instanceof HTMLVideoElement)) step(dx<0?1:-1);
          }}>
          {isVideo(item.path) ? <video key={item.id} className="h-[43dvh] w-full" controls playsInline src={item.url} aria-label={name(item.pet_id)}/> :
            <img className="h-[43dvh] w-full object-contain" src={item.url} alt={item.caption || name(item.pet_id)}/>}
        </div>
        <div className="flex items-center justify-between gap-1">
          <button type="button" className={button} aria-label="Previous" onClick={()=>step(-1)}><ChevronLeft/></button>
          <span>{new Date(item.created_at).toLocaleDateString()}</span>
          <button type="button" className={button} aria-label="Next" onClick={()=>step(1)}><ChevronRight/></button>
        </div>
        <div className="flex gap-2 overflow-auto">
          {visible.slice(Math.max(0,visible.indexOf(item)-2),Math.max(0,visible.indexOf(item)-2)+5).map(i=>
            <button type="button" key={i.id} aria-label={"View "+name(i.pet_id)+" "+i.caption} onClick={()=>setActive(i.id)}
              className={"relative size-14 shrink-0 overflow-hidden rounded-xl border-2 "+(item.id===i.id?"border-emerald-600":"border-transparent")}>
              <Tile url={i.url} video={isVideo(i.path)} alt={name(i.pet_id)}/>
            </button>)}
        </div>
        <form key={item.id} className="flex gap-2" onSubmit={e=>{e.preventDefault();patch({caption:String(new FormData(e.currentTarget).get("caption")).trim()});}}>
          <input className={field+" min-w-0"} placeholder="Add a caption" aria-label="Caption" name="caption" defaultValue={item.caption} maxLength={180}/>
          <button className={button}>Save</button>
        </form>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={item.favorite} aria-label="Favorite" className={button} onClick={()=>patch({favorite:!item.favorite})}><Heart className={item.favorite?"fill-rose-500":""}/></button>
          {!isVideo(item.path) && <button type="button" className={button} onClick={()=>{
            if (confirm("Use this as the Pet Passport photo? A separate copy will be accessible by public link and can appear on bookings. Deleting the gallery photo will not remove that copy."))
              void run("Updating photo…",async ()=>{onPortrait(item.pet_id,await setPortrait(owner,item));close();});
          }}>Set pet photo</button>}
          <button type="button" aria-label="Delete" className={button} onClick={()=>{
            if (confirm("Permanently delete this gallery item?")) void run("Deleting…",async ()=>{
              await removeItem(item);setItems(old=>old.filter(i=>i.id!==item.id));close();
            });
          }}><Trash2/></button>
        </div>
        {item.shared_booking ? <button type="button" className={button}
          onClick={()=>patch({shared_booking:null,shared_guru:null})}>Stop sharing with {recipients.find(c=>c.guru===item.shared_guru)?.name || "Guru"}</button> :
          recipients.length>0 ? <select className={field} aria-label="Share with a booked Guru" value="" onChange={e=>{
            const c = recipients.find(r=>r.booking===e.target.value);
            if (c && confirm("Share this item and its caption with "+c.name+" in Guru Bookings? They can save a copy."))
              patch({shared_booking:c.booking,shared_guru:c.guru});
          }}><option value="">Private · Share with a booked Guru</option>
            {recipients.map(c=><option key={c.booking} value={c.booking}>{c.name}</option>)}
          </select> : <p>Private · No eligible Guru for this pet</p>}
        {item.shared_booking && <p className="text-sm">Opened links can work for up to five minutes after you stop sharing.</p>}
      </fieldset>}
      {active && status}
    </dialog>
  </section>;
}
