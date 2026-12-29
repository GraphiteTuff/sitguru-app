"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { type HomepageCarouselAdminRow } from "@/lib/gurus/homepage-carousel-admin";
import { setHomepageGuruIncluded } from "./actions";

export default function CarouselRoster({ initialRows }: { initialRows: HomepageCarouselAdminRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "included" | "removed">("all");
  const [pending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const included = rows.filter((row) => row.included).length;
  const filtered = useMemo(() => rows.filter((row) => {
    const matches = (row.name + " " + row.location).toLowerCase().includes(query.trim().toLowerCase());
    return matches && (filter === "all" || row.included === (filter === "included"));
  }), [rows, query, filter]);

  function toggle(row: HomepageCarouselAdminRow) {
    setMessage(null);
    setActiveId(row.id);
    startTransition(async () => {
      try {
        const result = await setHomepageGuruIncluded(row.id, !row.included);
        if (!result.ok) {
          setMessage({ text: result.error || "Unable to save.", error: true });
          return;
        }
        const next = !row.included;
        setRows((previous) => previous.map((item) => item.id === row.id ? { ...item, included: next } : item));
        setMessage({ text: row.name + (next ? " is included in the carousel." : " was removed from the carousel."), error: false });
      } catch {
        setMessage({ text: "Unable to save selection. Please try again.", error: true });
      } finally {
        setActiveId(null);
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5"><p className="text-sm font-bold text-sky-800">Photo-ready profiles</p><p className="mt-2 text-3xl font-black text-sky-950">{rows.length}</p></div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><p className="text-sm font-bold text-emerald-800">Included</p><p className="mt-2 text-3xl font-black text-emerald-950">{included}</p></div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5"><p className="text-sm font-bold text-rose-800">Removed</p><p className="mt-2 text-3xl font-black text-rose-950">{rows.length - included}</p></div>
      </div>
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-bold text-slate-700">Search by name or location
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Gurus…" className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-3 text-sm text-slate-950 focus:outline-emerald-600" />
          </label>
          <label className="text-sm font-bold text-slate-700">Carousel status
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-950 sm:w-44">
              <option value="all">All eligible Gurus</option><option value="included">Included</option><option value="removed">Removed</option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-slate-600">Each visit displays up to 100 included Gurus, rotating recent signups and locations nationwide. All eligible included profiles have a chance to appear.</p>
        {message && <div role={message.error ? "alert" : "status"} className={"mt-4 rounded-xl border p-3 text-sm font-semibold " + (message.error ? "border-rose-200 bg-rose-50 text-rose-900" : "border-emerald-200 bg-emerald-50 text-emerald-900")}>{message.text}</div>}
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((row) => (
            <article key={row.id} className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={row.photo} alt={row.name} loading="lazy" className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover" />
              <div className="min-w-0 flex-1">
                <Link href={row.href} target="_blank" rel="noopener noreferrer" className="block break-words text-sm font-black text-slate-950 hover:underline">{row.name}</Link>
                <p className="mt-1 text-xs font-medium text-slate-600">{row.location}</p>
                <span className={"mt-2 inline-block rounded-full px-2 py-1 text-xs font-bold " + (row.included ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900")}>{row.included ? "Included" : "Removed"}</span>
                <button type="button" disabled={pending} onClick={() => toggle(row)} className={"mt-2 block w-full rounded-lg border px-2 py-2 text-xs font-bold disabled:opacity-50 " + (row.included ? "border-rose-200 text-rose-800 hover:bg-rose-50" : "border-emerald-200 text-emerald-800 hover:bg-emerald-50")}>
                  {pending && activeId === row.id ? "Saving…" : row.included ? "Remove from carousel" : "Restore to carousel"}
                </button>
              </div>
            </article>
          ))}
        </div>
        {!filtered.length && <p className="py-8 text-center text-sm font-medium text-slate-600">No eligible Gurus match your filters.</p>}
      </section>
    </div>
  );
}
