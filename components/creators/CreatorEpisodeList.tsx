"use client";

import {useState, type ReactNode} from "react";
import {ChevronLeft, ChevronRight} from "lucide-react";

const PAGE_SIZE = 5;

/** Keep the creator profile compact while preserving access to the episode archive. */
export default function CreatorEpisodeList({entries}:{entries:ReactNode[]}) {
  const [page,setPage] = useState(0);
  const total = entries.length;
  const pageCount = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0,pageCount-1));
  const start = currentPage * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE,total);
  const buttonClass = "inline-flex min-h-10 items-center justify-center gap-1 rounded-full border border-violet-200 bg-white px-3 py-1.5 text-xs font-bold !text-violet-800 hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-800 disabled:cursor-not-allowed disabled:opacity-40";

  if (!total) return null;
  return <div className="mt-3 space-y-2">
    <div className="space-y-2">{entries.slice(start,end)}</div>
    {pageCount>1&&<nav aria-label="Episode pages" className="flex flex-wrap items-center justify-between gap-2 pt-2">
      <button type="button" className={buttonClass} disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}><ChevronLeft aria-hidden="true" className="h-4 w-4"/>Previous</button>
      <span aria-live="polite" aria-atomic="true" className="text-xs font-semibold text-slate-600">{start+1}–{end} of {total}</span>
      <button type="button" className={buttonClass} disabled={currentPage===pageCount-1} onClick={()=>setPage(currentPage+1)}>Next<ChevronRight aria-hidden="true" className="h-4 w-4"/></button>
    </nav>}
  </div>;
}
