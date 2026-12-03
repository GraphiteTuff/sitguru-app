"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
type Stats={available:boolean;scans?:number;signups?:number;firstBookings?:number;trackingEnabled?:boolean;reason?:string;error?:string};
export default function GuruQrReferralStats(){
 const [stats,setStats]=useState<Stats|null>(null);
 useEffect(()=>{let live=true;fetch("/api/referrals/guru-qr/me",{cache:"no-store"}).then(r=>r.json()).then((s:Stats)=>{if(live)setStats(s);}).catch(()=>{if(live)setStats({available:false,error:"QR referral metrics temporarily unavailable"});});return()=>{live=false;};},[]);
 return <section className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
  <p className="text-xs font-black uppercase tracking-widest text-[#0D5C3A]">Meet Pet Parents in person</p>
  <h2 className="mt-2 text-xl font-black text-slate-950">My QR referral activity</h2>
  <p className="mt-1 text-sm leading-6 text-slate-600">Track scans, referred signups and their first completed bookings. Referral rewards follow the existing eligibility rules.</p>
  {stats?.available?<div className="mt-4 grid grid-cols-3 gap-2">{[["QR scans",stats.scans],["Signups",stats.signups],["First bookings",stats.firstBookings]].map(([label,value])=><div key={label} className="rounded-2xl bg-emerald-50 p-3"><p className="text-2xl font-black text-[#0D5C3A]">{value??"—"}</p><p className="text-xs font-bold text-slate-700">{label}</p></div>)}</div>:<p className="mt-3 text-sm text-slate-600" role="status">{stats?.error||stats?.reason||"Loading QR activity…"}</p>}
  {stats?.available&&stats.error?<p className="mt-3 text-sm text-slate-600" role="status">{stats.error}</p>:null}
  {stats?.available&&stats.trackingEnabled===false?<p className="mt-3 text-sm text-amber-800">Referral tracking for this code is disabled.</p>:null}
  <Link href="/guru/dashboard/promote#share-guru-profile" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white">Show my QR code</Link>
 </section>;
}
