"use client";

import Link from "next/link";
import { useState } from "react";
import { BarChart3, ClipboardCheck, ArrowRight } from "lucide-react";
import { formatHours } from "@/lib/internship/hours";
import type { StudentOverview } from "@/lib/internship/student-overview";

const segments = [
  { key: "completed", label: "Approved", color: "#047857", className: "bg-emerald-700" },
  { key: "awaitingReview", label: "In review", color: "#7c3aed", className: "bg-violet-700" },
  { key: "actionable", label: "To do", color: "#2563eb", className: "bg-blue-600" },
] as const;

export default function InternProgressCharts({
  weeks, counts, hoursHref, assignmentsHref,
}: Pick<StudentOverview, "weeks" | "counts"> & { hoursHref: string; assignmentsHref: string }) {
  const [range, setRange] = useState<4 | 8 | "all">(4);
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<(typeof segments)[number]["key"] | null>(null);
  const visible = range === "all" ? weeks : weeks.slice(-range);
  const selected = visible.find(row => row.week === selectedWeek) || visible.at(-1);
  const max = Math.max(1, ...visible.map(row => Math.max(row.logged, row.target ?? 0)));
  const total = segments.reduce((sum, item) => sum + counts[item.key], 0);
  let end = 0;
  const stops = segments.filter(item => counts[item.key] > 0).map(item => {
    const start = end;
    end += total ? counts[item.key] / total * 100 : 0;
    return `${item.color} ${start}% ${end}%`;
  });
  const selectedItem = segments.find(item => item.key === selectedSegment);
  return (
    <section aria-label="Interactive internship progress" className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <article className="min-w-0 rounded-2xl border border-sky-100 bg-gradient-to-br from-white to-sky-50/70 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-black text-slate-900"><BarChart3 size={19} className="text-blue-700" aria-hidden="true" /> Weekly hours</h2>
          <div className="flex rounded-lg border border-sky-200 bg-white p-0.5" aria-label="Hours chart range">
            {([4, 8, "all"] as const).map(value => <button key={value} onClick={() => { setRange(value); setSelectedWeek(null); }} type="button" aria-pressed={range === value} className={`min-h-10 rounded-md px-2.5 text-xs font-bold ${range === value ? "bg-blue-700 !text-white" : "text-blue-900 hover:bg-blue-50"}`}>{value === "all" ? "Term" : `${value} wk`}</button>)}
          </div>
        </div>
        {visible.length ? <>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Approved <span className="ml-2 h-2.5 w-2.5 rounded-sm bg-sky-300" /> Other logged <span className="ml-2 h-0.5 w-4 border-t-2 border-dashed border-violet-700" /> Goal</div>
          <div className="mt-3 flex h-32 min-w-0 items-end gap-2 overflow-x-auto pb-1" aria-label="Weekly logged and approved hours">
            {visible.map(row => <button type="button" key={row.week} aria-pressed={selected?.week === row.week} aria-label={`Week ${row.week}: ${formatHours(row.logged)} logged, ${formatHours(row.approved)} approved${row.target == null ? "" : `, goal ${formatHours(row.target)}`}`} onClick={() => setSelectedWeek(row.week)} className={`flex h-full min-w-8 flex-1 flex-col items-center justify-end rounded-lg px-1 pt-1 focus-visible:outline-2 focus-visible:outline-blue-700 ${selected?.week === row.week ? "bg-blue-100/70" : "hover:bg-blue-50"}`}>
              <span className="relative flex h-full w-full max-w-10 flex-col justify-end overflow-hidden rounded-md border border-sky-100 bg-white" aria-hidden="true">
                <span className="absolute inset-x-0 bottom-0 bg-sky-300" style={{ height: `${row.logged / max * 100}%` }} />
                <span className="absolute inset-x-0 bottom-0 bg-emerald-600" style={{ height: `${row.approved / max * 100}%` }} />
                {row.target != null ? <span className="absolute inset-x-0 border-t-2 border-dashed border-violet-700" style={{ bottom: `calc(${row.target / max * 100}% - 1px)` }} /> : null}
              </span>
              <span className="mt-1 text-xs font-bold text-slate-700">{row.week === 0 ? "Start" : `W${row.week}`}</span>
            </button>)}
          </div>
          {selected ? <p className="mt-2 text-sm font-semibold text-slate-700" aria-live="polite">{selected.week === 0 ? "Pre-start" : `Week ${selected.week}`} · {formatHours(selected.logged)}h logged · {formatHours(selected.approved)}h approved{selected.target != null ? ` · ${formatHours(selected.target)}h goal` : ""}</p> : null}
        </> : <p className="my-4 text-sm text-slate-600">Your logged hours will appear here.</p>}
        <Link className="mt-2 inline-flex min-h-10 items-center gap-1 text-sm font-bold text-blue-800" href={hoursHref}>View hours <ArrowRight size={15} aria-hidden="true" /></Link>
      </article>
      <article className="min-w-0 rounded-2xl border border-violet-100 bg-gradient-to-br from-white to-violet-50/70 p-4 shadow-sm">
        <h2 className="flex items-center gap-2 font-black text-slate-900"><ClipboardCheck size={19} className="text-violet-700" aria-hidden="true" /> Assignment progress</h2>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full" role="img" aria-label={`${counts.completed} approved, ${counts.awaitingReview} in review, ${counts.actionable} to do`} style={{ background: total ? `conic-gradient(${stops.join(",")})` : "#e2e8f0" }}>
            <div className="flex h-[76%] w-[76%] flex-col items-center justify-center rounded-full bg-white text-slate-900">
              <span className="text-2xl font-black">{selectedItem ? counts[selectedItem.key] : total ? `${Math.round(counts.completed / total * 100)}%` : "—"}</span>
              <span className="text-xs font-semibold">{selectedItem ? selectedItem.label : "approved"}</span>
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            {segments.map(item => <button type="button" key={item.key} aria-pressed={selectedSegment === item.key} onClick={() => setSelectedSegment(old => old === item.key ? null : item.key)} className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-sm font-semibold text-slate-800 ${selectedSegment === item.key ? "bg-violet-100 ring-1 ring-violet-300" : "hover:bg-white"}`}>
              <span className={`h-3 w-3 shrink-0 rounded-full ${item.className}`} aria-hidden="true" /><span className="flex-1">{item.label}</span><strong className="tabular-nums">{counts[item.key]}</strong>
            </button>)}
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-600">{total ? `${counts.completed} of ${total} assignments approved` : "No assignments yet."} · Select a status to inspect it.</p>
        <Link className="mt-2 inline-flex min-h-10 items-center gap-1 text-sm font-bold text-violet-800" href={assignmentsHref}>View assignments <ArrowRight size={15} aria-hidden="true" /></Link>
      </article>
    </section>
  );
}
