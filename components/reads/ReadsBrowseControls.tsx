import Link from "next/link";
import {Search} from "lucide-react";
import type { ReadsCategoryConfig } from "@/lib/reads/category-config";
export default function ReadsBrowseControls({config,searchParams={},podcast=false,studio=false}:{config:ReadsCategoryConfig;searchParams?:Record<string,string|undefined>;podcast?:boolean;studio?:boolean}){
 const filterKeys=new Set(config.filters.map(chip=>chip.param));
 const urlFor=(param?:string,value?:string)=>{
   const params=new URLSearchParams();
   for(const [key,v] of Object.entries(searchParams))if(v&&!filterKeys.has(key))params.set(key,v);
   if(param&&value)params.set(param,value);
   return config.href+(params.size?"?"+params.toString():"");
 };
 const active=config.filters.some(chip=>searchParams[chip.param]===chip.value);
 const tone=studio?"bg-[#c83d50] !text-white":podcast?"bg-[#7C3AED] !text-white":"bg-[#166534] !text-white";
 const idle=studio?"border border-white/20 bg-[#30283e] !text-violet-100 hover:border-violet-300":"border border-slate-200 bg-white !text-[#0F2744] hover:border-[#CFE6D5]";
 return <div className={"space-y-3 rounded-xl border p-3 shadow-sm "+(studio?"border-white/15 bg-[#242133]":"border-slate-200 bg-white")}>
   <div className="flex flex-wrap items-center gap-2">
    <form action={config.href} className="flex min-w-0 basis-full flex-1 items-center gap-2 sm:basis-0">
     <label htmlFor={config.key+"-search"} className="sr-only">Search {config.label}</label>
     <div className={"flex min-w-0 flex-1 items-center gap-2 rounded-full border px-3 "+(studio?"border-white/20 bg-[#191825]":"border-slate-200")}>
      <Search className={"h-4 w-4 shrink-0 "+(studio?"text-violet-300":"text-slate-500")}/>
      <input id={config.key+"-search"} name="q" defaultValue={searchParams.q||""} placeholder={config.searchPlaceholder} className={"h-10 min-w-0 flex-1 bg-transparent text-sm outline-none "+(studio?"!text-white placeholder:!text-slate-400":"text-[#0F2744]")}/>
     </div>
     {Object.entries(searchParams).map(([key,v])=>key!=="q"&&v?<input key={key} type="hidden" name={key} value={v}/>:null)}
     <button type="submit" className={"h-10 rounded-full px-4 text-sm font-bold "+tone}>Search</button>
    </form>
    {podcast&&<Link href="/reads/partner?type=podcast" className={"inline-flex h-10 shrink-0 items-center rounded-full border border-violet-300 px-4 text-xs font-bold "+(studio?"!text-violet-100":"!text-violet-800")}>Share Your Podcast</Link>}
   </div>
   <nav aria-label={config.label+" filters"} className="flex flex-wrap gap-2">
    <Link href={urlFor()} aria-current={!active?"true":undefined} className={"rounded-full px-3 py-1.5 text-xs font-bold "+(!active?tone:idle)}>All {config.label}</Link>
    {config.filters.map(chip=>{
     const selected=searchParams[chip.param]===chip.value;
     return <Link key={chip.param+chip.value} href={urlFor(selected?undefined:chip.param,selected?undefined:chip.value)} aria-current={selected?"true":undefined} className={"rounded-full px-3 py-1.5 text-xs font-bold "+(selected?tone:idle)}>{chip.label}</Link>;
    })}
   </nav>
 </div>;
}
