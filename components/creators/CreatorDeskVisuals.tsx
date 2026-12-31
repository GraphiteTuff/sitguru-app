import type {ReactNode} from "react";
import type {LucideIcon} from "lucide-react";
import {Mic,ShoppingBag,BookOpen,Video,CalendarDays,HeartHandshake,Palette,Rss,ArrowUpRight} from "lucide-react";
import type {CreatorKind} from "@/lib/creators/model";
export const CREATOR_TOOLS=[
 {kind:"episode",title:"Podcast episodes",detail:"Share a conversation",Icon:Mic,color:"violet"},
 {kind:"product",title:"Products",detail:"Showcase merchandise",Icon:ShoppingBag,color:"emerald"},
 {kind:"book",title:"Books",detail:"Share a publication",Icon:BookOpen,color:"blue"},
 {kind:"video",title:"Videos",detail:"Share a video or clip",Icon:Video,color:"rose"},
 {kind:"event",title:"Events",detail:"Promote a workshop",Icon:CalendarDays,color:"amber"},
 {kind:"donation",title:"Support links",detail:"Support the mission",Icon:HeartHandshake,color:"pink"},
 {kind:"brand_asset",title:"Brand assets",detail:"Submit artwork and logos",Icon:Palette,color:"indigo"},
 {kind:"podcast_feed",title:"Podcast feed",detail:"Submit a public RSS feed",Icon:Rss,color:"orange"},
] as const satisfies ReadonlyArray<{kind:CreatorKind;title:string;detail:string;Icon:LucideIcon;color:string}>;
export const TONES={
 emerald:{card:"border-emerald-200 bg-emerald-50",icon:"bg-emerald-600",ink:"!text-emerald-800"},
 violet:{card:"border-violet-200 bg-violet-50",icon:"bg-violet-600",ink:"!text-violet-800"},
 blue:{card:"border-blue-200 bg-blue-50",icon:"bg-blue-600",ink:"!text-blue-800"},
 orange:{card:"border-orange-200 bg-orange-50",icon:"bg-orange-600",ink:"!text-orange-900"},
 pink:{card:"border-pink-200 bg-pink-50",icon:"bg-pink-600",ink:"!text-pink-800"},
 amber:{card:"border-amber-200 bg-amber-50",icon:"bg-amber-600",ink:"!text-amber-900"},
 rose:{card:"border-rose-200 bg-rose-50",icon:"bg-rose-600",ink:"!text-rose-800"},
 indigo:{card:"border-indigo-200 bg-indigo-50",icon:"bg-indigo-600",ink:"!text-indigo-800"},
 slate:{card:"border-slate-200 bg-slate-50",icon:"bg-slate-500",ink:"!text-slate-700"},
} as const;
export type Tone=keyof typeof TONES;
export const REVIEW_STATES=[
 {key:"submitted",label:"Awaiting review",tone:"amber"},
 {key:"published",label:"Published",tone:"emerald"},
 {key:"changes_requested",label:"Changes requested",tone:"orange"},
 {key:"accepted",label:"Accepted privately",tone:"blue"},
 {key:"withdrawn",label:"Withdrawn",tone:"slate"}
] as const satisfies ReadonlyArray<{key:string;label:string;tone:Tone}>;
export function StatusPill({status}:{status:string}){
 const s=REVIEW_STATES.find(x=>x.key===status);const t=TONES[s?.tone||"slate"];
 return <span className={"inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold "+t.card+" "+t.ink}><span aria-hidden="true" className={"h-2 w-2 rounded-full "+t.icon}/>{s?.label||status.replaceAll("_"," ")}</span>;
}
export function MetricCard({label,value,Icon,tone,detail}:{label:string;value:number|null;Icon:LucideIcon;tone:Tone;detail?:string}){
 const t=TONES[tone];return <article className={"min-w-0 rounded-2xl border p-3 shadow-sm sm:p-4 "+t.card}><div className={"mb-3 grid h-10 w-10 place-items-center rounded-xl text-white "+t.icon}><Icon className="h-5 w-5" aria-hidden="true"/></div><p className="break-words text-xs font-bold !text-slate-700">{label}</p><p className={"mt-1 break-words text-2xl font-black tabular-nums sm:text-3xl "+t.ink}>{value===null?"—":value.toLocaleString("en-US")}</p>{detail&&<p className="mt-1 text-xs !text-slate-600">{detail}</p>}</article>;
}
export function ContentPipeline({counts,unavailable=false}:{counts:Record<string,number>;unavailable?:boolean}){
 const total=REVIEW_STATES.reduce((sum,s)=>sum+(counts[s.key]||0),0);
 return <section className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm sm:p-5"><p className="text-xs font-bold uppercase tracking-widest !text-indigo-700">Publication workflow</p><h2 className="mt-1 text-xl font-black !text-[#0F2744]">Content pipeline</h2><p className="mt-1 text-xs !text-slate-600">{unavailable?"Submission data unavailable":total+" recent submissions"}</p>{!unavailable&&total>0?<div className="mt-4 flex h-4 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">{REVIEW_STATES.filter(s=>counts[s.key]).map(s=><div key={s.key} className={TONES[s.tone].icon} style={{width:100*counts[s.key]/total+"%"}}/>)}</div>:<div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm !text-slate-600">{unavailable?"Metrics will appear when the review queue is available.":"New submissions will appear in this pipeline."}</div>}<div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,100px),1fr))] gap-2">{REVIEW_STATES.map(s=><div key={s.key} className={"rounded-xl border p-3 "+TONES[s.tone].card+" "+TONES[s.tone].ink}><p className="text-xs font-bold">{s.label}</p><p className="mt-1 text-xl font-black tabular-nums">{unavailable?"—":counts[s.key]||0}</p></div>)}</div></section>;
}
export function ToolGrid({href,counts}:{href:(kind:CreatorKind)=>string;counts?:Record<string,number>}){
 return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,145px),1fr))] gap-3">{CREATOR_TOOLS.map(tool=>{const t=TONES[tool.color];return <a key={tool.kind} href={href(tool.kind)} className={"min-w-0 rounded-2xl border p-3 shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 sm:p-4 "+t.card}><div className="flex items-center justify-between gap-2"><span className={"grid h-10 w-10 shrink-0 place-items-center rounded-xl !text-white "+t.icon}><tool.Icon className="h-5 w-5" aria-hidden="true"/></span><ArrowUpRight className={"h-4 w-4 shrink-0 "+t.ink}/></div><h3 className={"mt-3 break-words text-sm font-black "+t.ink}>{tool.title}</h3><p className="mt-1 text-xs !text-slate-700">{counts?((counts[tool.kind]||0)+" recent submissions"):tool.detail}</p></a>})}</div>;
}
export function DeskSection({id,title,eyebrow,tone,Icon,children}:{id?:string;title:string;eyebrow?:string;tone:Tone;Icon:LucideIcon;children:ReactNode}){
 const t=TONES[tone];return <section id={id} className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className={"flex items-center gap-3 border-b p-4 "+t.card}><div className={"grid h-10 w-10 shrink-0 place-items-center rounded-xl !text-white "+t.icon}><Icon className="h-5 w-5" aria-hidden="true"/></div><div>{eyebrow&&<p className={"text-xs font-bold uppercase tracking-wider "+t.ink}>{eyebrow}</p>}<h2 className="text-lg font-black !text-[#0F2744] sm:text-xl">{title}</h2></div></div><div className="space-y-3 p-4 sm:p-5">{children}</div></section>;
}
