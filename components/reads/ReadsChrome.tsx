"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BookOpen, Search } from "lucide-react";

const nav=[
  ["/reads","Overview"],["/reads/podcasts","Podcasts"],["/reads/books","Books"],
  ["/reads/magazines","Magazines"],["/reads/videos","Videos"],["/reads/authors","Authors & Creators"],
  ["/reads/team-picks","Team Picks"],["/reads/guru-picks","Guru Picks"],
  ["/reads/pet-parent-picks","Pet Parent Picks"],["/reads/partner","Partner"]
] as const;

export default function ReadsChrome({children}:{children:ReactNode}) {
  const path=(usePathname()||"/reads").replace(/\/$/,"");
  return <div data-reads-shell className="min-h-screen w-full min-w-0 max-w-full bg-[#F8FAF9] text-[#0F2744]">
    <div className="border-y border-[#CFE6D5] bg-white">
      <div className="mx-auto flex w-full min-w-0 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/reads" className="hidden shrink-0 items-center gap-1.5 text-xs font-extrabold !text-[#166534] lg:flex"><BookOpen className="h-4 w-4"/>Reads &amp; Listens</Link>
        <nav aria-label="Reads and Listens" data-reads-scroll-rail className="flex min-w-0 max-w-full flex-1 items-center gap-4 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {nav.map(([href,label])=>{
            const active=path===href||(href!=="/reads"&&path.startsWith(href+"/"));
            return <Link key={href} href={href} aria-current={active?"page":undefined} className={"shrink-0 whitespace-nowrap border-b-2 px-0.5 py-3 text-xs font-bold transition "+(active?(href==="/reads/podcasts"?"border-[#7C3AED] !text-[#6D28D9]":"border-[#166534] !text-[#166534]"):"border-transparent !text-[#0F2744] hover:border-[#CFE6D5]")}>{label}</Link>;
          })}
        </nav>
        <Link href="/reads/search" aria-label="Search Reads and Listens" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#E8F3EB] !text-[#166534]"><Search className="h-4 w-4"/></Link>
      </div>
    </div>
    <div data-reads-content className="w-full min-w-0 max-w-full">{children}</div>
  </div>;
}
