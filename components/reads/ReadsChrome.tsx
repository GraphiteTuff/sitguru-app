"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BookOpen, Search } from "lucide-react";

import {READS_PUBLIC_NAV as nav} from "@/lib/reads/public-nav";

export default function ReadsChrome({children}:{children:ReactNode}) {
  const path=(usePathname()||"/reads").replace(/\/$/,"");
  const reading=["/reads/books","/reads/magazines","/reads/authors","/reads/team-picks","/reads/guru-picks","/reads/pet-parent-picks","/reads/partner"].includes(path);
  const video=path==="/reads/videos";
  const studio=reading||video||path==="/reads/creators"||path==="/reads"||path==="/reads/podcasts"||path.startsWith("/reads/podcasts/category/")||/^\/reads\/creators\/[^/]+$/.test(path)&&!["/reads/creators/studio","/reads/creators/staff","/reads/creators/auth","/reads/creators/out","/reads/creators/share","/reads/creators/sign-in"].includes(path);
  return <div data-reads-shell className={"min-h-screen w-full min-w-0 max-w-full "+(studio?(reading||path==="/reads/creators"?"bg-[#faf9fc] text-[#18151e]":"bg-[#11111c] text-white"):"bg-[#F8FAF9] text-[#0F2744]")}>
    <div className={studio?"border-y border-white/10 bg-[#191825]":"border-y border-[#CFE6D5] bg-white"}>
      <div className="mx-auto flex w-full min-w-0 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/reads" className={"hidden shrink-0 items-center gap-1.5 text-xs font-extrabold lg:flex "+(studio?"!text-violet-200":"!text-[#166534]")}><BookOpen className="h-4 w-4"/>Reads &amp; Listens</Link>
        <nav aria-label="Reads and Listens" data-reads-scroll-rail className="flex min-w-0 max-w-full flex-1 items-center gap-4 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {nav.map(([href,label])=>{
            const active=path===href||(href!=="/reads"&&path.startsWith(href+"/"));
            return <Link key={href} href={href} aria-current={active?"page":undefined} className={"shrink-0 whitespace-nowrap border-b-2 px-0.5 py-3 text-xs font-bold transition "+(studio?(active?"border-[#ff747e] !text-white":"border-transparent !text-slate-300 hover:border-violet-400"):active?((href==="/reads/podcasts"||href==="/reads/creators")?"border-[#7C3AED] !text-[#6D28D9]":"border-[#166534] !text-[#166534]"):(href==="/reads/creators"?"border-transparent !text-[#6D28D9] hover:border-[#7C3AED]":"border-transparent !text-[#0F2744] hover:border-[#CFE6D5]"))}>{label}</Link>;
          })}
        </nav>
        <Link href="/reads/search" aria-label="Search Reads and Listens" className={"grid h-9 w-9 shrink-0 place-items-center rounded-full "+(studio?"bg-[#332949] !text-violet-200":"bg-[#E8F3EB] !text-[#166534]")}><Search className="h-4 w-4"/></Link>
      </div>
    </div>
    <div data-reads-content className="w-full min-w-0 max-w-full">{children}</div>
  </div>;
}
