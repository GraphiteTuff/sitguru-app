"use client";
import { useState } from "react";
import { usePathname,useSearchParams } from "next/navigation";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { SCOUT_AVATAR } from "@/lib/companions/avatar-assets";
import ScoutGrowthAdvisor from "./ScoutGrowthAdvisor";

export default function StaffScoutGrowthLauncher(){
  const path=usePathname();
  const params=useSearchParams();
  const [open,setOpen]=useState(false);
  if(path==="/manager/growth-intelligence"||path==="/manager/ai-search-intelligence"||path==="/manager/messaging")return null;
  const period=params.get("registrationPeriod")||"week";
  return <div className="mb-3 rounded-xl border border-emerald-100 bg-white p-2 shadow-sm">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm font-bold text-emerald-900">
      <Image src={SCOUT_AVATAR.src} alt="" width={36} height={36} className="h-9 w-9 rounded-full object-cover" style={{objectPosition:SCOUT_AVATAR.objectPosition}}/>
      <span className="flex-1">Ask Scout <span className="ml-1 text-xs font-medium text-slate-600">Growth Intelligence</span></span><ChevronDown size={18} className={open?"rotate-180":""}/>
    </button>
    {open&&<ScoutGrowthAdvisor key={period} period={period}/>}
  </div>;
}
