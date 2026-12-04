import Link from "next/link";
import {Search} from "lucide-react";
import type { ReadsCategoryConfig } from "@/lib/reads/category-config";
export default function ReadsBrowseControls({config,searchParams={},podcast=false}:{config:ReadsCategoryConfig;searchParams?:Record<string,string|undefined>;podcast?:boolean}){
 const filterKeys=new Set(config.filters.map(chip=>chip.param));
 const urlFor=(param?:string,value?:string)=>{
   const params=new URLSearchParams();
   for(const [key,v] of Object.entries(searchParams))if(v&&!filterKeys.has(key))params.set(key,v);
   if(param&&value)params.set(param,value);
   return config.href+(params.size?"?"+params.toString():"");
 };
 const active=config.filters.some(chip=>searchParams[chip.param]===chip.value);
 const tone=podcast?"bg-[#7C3AED] !text-white":"bg-[#166534] !text-white";
 return <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
   <div className="flex flex-wrap items-center gap-2">
    <form action={config.href} className="flex min-w-0 basis-full flex-1 items-center gap-2 sm:basis-0">
     <label htmlFor={config.key+"-search"} className="sr-only">Search {config.label}</label>
     <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-slate-200 px-3">
      <Search className="h-4 w-4 shrink-0 text-slate-500"/>
      <input id={config.key+"-search"} name="q" defaultValue={searchParams.q||""} placeholder={config.searchPlaceholder} className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[#0F2744] outline-none"/>
     </div>
     {Object.entries(searchParams).map(([key,v])=>key!=="q"&&v?<input key={key} type="hidden" name={key} value={v}/>:null)}
     <button type="submit" className={"h-10 rounded-full px-4 text-sm font-bold "+tone}>Search</button>
    </form>
    {podcast&&<Link href="/reads/partner?type=podcast" className="inline-flex h-10 shrink-0 items-center rounded-full border border-violet-300 px-4 text-xs font-bold !text-violet-800">Share Your Podcast</Link>}
   </div>
   <nav aria-label={config.label+" filters"} className="flex flex-wrap gap-2">
    <Link href={urlFor()} aria-current={!active?"true":undefined} className={"rounded-full px-3 py-1.5 text-xs font-bold "+(!active?tone:"border border-slate-200 !text-[#0F2744]")}>All {config.label}</Link>
    {config.filters.map(chip=>{
     const selected=searchParams[chip.param]===chip.value;
     return <Link key={chip.param+chip.value} href={urlFor(selected?undefined:chip.param,selected?undefined:chip.value)} aria-current={selected?"true":undefined} className={"rounded-full px-3 py-1.5 text-xs font-bold "+(selected?tone:"border border-slate-200 bg-white !text-[#0F2744] hover:border-[#CFE6D5]")}>{chip.label}</Link>;
    })}
   </nav>
 </div>;
}
