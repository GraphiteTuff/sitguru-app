import Link from "next/link";
import { BookOpen, Headphones, Heart, Newspaper, PawPrint, Sparkles, Users, Video } from "lucide-react";
import {READS_FORMAT_NAV} from "@/lib/reads/constants";
import type {ReadsContentDetail} from "@/lib/reads/types";
const icons={book:BookOpen,magazine:Newspaper,podcast:Headphones,video:Video,author:Users,team:Sparkles,guru:PawPrint,pet_parent:Heart};
const tones={book:"bg-[#E6F3EA] text-[#166534]",magazine:"bg-[#FFF2E8] text-[#9A3412]",podcast:"bg-[#F3E8FF] text-[#6D28D9]",video:"bg-[#EAF2FF] text-[#2563EB]",author:"bg-[#E7EFF8] text-[#0F2744]",team:"bg-[#FCE7F3] text-[#9D174D]",guru:"bg-[#E3F1E7] text-[#0D5C3A]",pet_parent:"bg-[#FCEEF2] text-[#9F1239]"};
const descriptions={book:"Helpful reads",magazine:"Lifestyle & care",podcast:"On the Mic",video:"Training & tips",author:"Meet our contributors",team:"Our staff picks",guru:"From our Pet Gurus",pet_parent:"Community favorites"};
export default function FormatNavCards({variant="icons",samples}:{variant?:"icons"|"cards";samples?:Partial<Record<"book"|"magazine"|"podcast",ReadsContentDetail[]>>}){
 const rows=variant==="cards"?READS_FORMAT_NAV.filter(x=>["book","magazine","podcast"].includes(x.format)):READS_FORMAT_NAV;
 return <nav aria-label="Explore media formats" className={"grid gap-2 "+(variant==="cards"?"grid-cols-1 sm:grid-cols-3":"grid-cols-2 sm:grid-cols-4 lg:grid-cols-8")}>
  {rows.map(item=>{
   const key=item.format as keyof typeof icons;const Icon=icons[key]||BookOpen;
   const list=samples?.[key as "book"|"magazine"|"podcast"]||[];
   return <Link key={item.href} href={item.href} className={"flex min-h-[100px] flex-col items-center justify-center gap-1 rounded-xl border border-white/70 px-2 py-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#166534] "+(tones[key]||tones.book)}>
    <Icon className="mb-1 h-6 w-6" aria-hidden="true"/>
    <span className="text-xs font-extrabold !text-[#0F2744] sm:text-sm">{item.format==="author"?"Authors & Experts":item.label}</span>
    <span className="text-[11px] font-medium leading-4 !text-slate-700">{descriptions[key]}</span>
    {variant==="cards"&&list.slice(0,2).map(x=><span key={x.id} className="line-clamp-1 text-xs font-bold !text-[#0F2744]">{x.title}</span>)}
   </Link>;
  })}
 </nav>;
}
