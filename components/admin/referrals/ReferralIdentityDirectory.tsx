"use client";
import { useMemo, useState } from "react";

export type ReferralIdentity = {
  identity_key: string;
  primary_code: string;
  display_name: string;
  owner_type: string;
  programs: string[];
  code_count: number;
  linked_login: boolean;
  alias_count: number;
  confirmed_signups: number;
  confirmed_first_bookings: number;
  health: string;
};

function label(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

export default function ReferralIdentityDirectory({ rows, unavailable, audience }: {
  rows: ReferralIdentity[]; unavailable: boolean; audience: "admin" | "manager";
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);
  const kinds = useMemo(() => Array.from(new Set(rows.flatMap(r => r.programs))).sort(), [rows]);
  const filtered = useMemo(() => rows.filter(r =>
    (filter === "all" || (filter === "review" ? r.health !== "registered" : r.programs.includes(filter))) &&
    [r.display_name, r.primary_code, ...r.programs].join(" ").toLowerCase().includes(search.trim().toLowerCase())
  ), [rows, search, filter]);
  const tiles = [
    ["Referral identities", rows.length, "bg-emerald-50 text-emerald-900"],
    ["Registered logins", rows.filter(r => r.linked_login).length, "bg-sky-50 text-sky-900"],
    ["Confirmed signups", rows.reduce((n,r) => n + Number(r.confirmed_signups), 0), "bg-violet-50 text-violet-900"],
    ["First bookings", rows.reduce((n,r) => n + Number(r.confirmed_first_bookings), 0), "bg-teal-50 text-teal-900"],
    ["Owner review", rows.filter(r => r.health !== "registered").length, "bg-amber-50 text-amber-900"],
  ] as const;
  return (
    <section className="min-w-0 space-y-4 rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-emerald-700">PawPerks · All-time identity ledger</p>
        <h2 className="mt-1 text-2xl font-black text-slate-950">Referral Command Center</h2>
        <p className="mt-1 text-sm text-slate-600">One current share code per identity. Historical program records are retained for attribution and reward accounting. Partner and creator brands have their own identity.</p>
      </div>
      {unavailable ? <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">Identity directory unavailable. Do not treat missing data as zero referrals.</p> : <>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {tiles.map(([name,value,tone]) => <div key={name} className={"min-w-0 rounded-2xl p-3 "+tone}><p className="text-xs font-bold">{name}</p><p className="mt-1 text-2xl font-black tabular-nums">{value.toLocaleString()}</p></div>)}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input aria-label="Search referral identities" className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm text-slate-900" value={search} placeholder="Search name or current code" onChange={e => {setSearch(e.target.value);setPage(0);}} />
          <select aria-label="Filter referral identities" className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900" value={filter} onChange={e => {setFilter(e.target.value);setPage(0);}}>
            <option value="all">All identities</option><option value="review">Owner review</option>
            {kinds.map(k => <option key={k} value={k}>{label(k)}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          {filtered.slice(page*20,page*20+20).map(r => <article key={r.identity_key} className="grid min-w-0 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
            <div className="min-w-0"><p className="break-words font-black text-slate-950">{r.display_name}</p><p className="break-words text-xs font-semibold text-slate-500">{r.programs.map(label).join(" · ")}</p></div>
            <div className="min-w-0"><p className="font-mono font-black text-emerald-900">{r.primary_code}</p><p className="text-xs text-slate-600">{r.health === "registered" ? "Registered" : label(r.health)}</p></div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-slate-700"><span>{r.confirmed_signups} signups</span><span>{r.confirmed_first_bookings} bookings</span><span>{r.alias_count} saved link aliases</span></div>
          </article>)}
          {!filtered.length && <p className="p-3 text-sm text-slate-600">No matching identities.</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700"><span>{filtered.length} matching identities</span><div className="flex gap-2"><button className="rounded-xl border px-3 py-2 disabled:opacity-40" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="rounded-xl border px-3 py-2 disabled:opacity-40" disabled={(page+1)*20>=filtered.length} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
      </>}
      <p className="text-xs text-slate-600">{audience==="admin" ? "Use the existing inventory and payout desks below for ownership corrections and financial approvals." : "Read-only oversight. Send ownership or payout exceptions to Admin; this view cannot issue or change rewards."}</p>
    </section>
  );
}
