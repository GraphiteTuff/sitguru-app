"use client";

import {useState} from "react";

/** Standalone high-contrast QR. Enlarging the code is a display action, not social sharing. */
export default function GuruScanQr({qrHref,cta,profileOnly=false}:{qrHref:string;cta:string;profileOnly?:boolean}){
  const [failed,setFailed]=useState("");
  return (
    <section data-guru-scan-qr="true" aria-label="In-person profile QR code" className="mx-auto mt-4 w-full max-w-[560px] rounded-2xl border border-emerald-200 bg-white px-3 py-5 text-center sm:p-6">
      <p className="text-xs font-black uppercase tracking-[0.16em] text-[#0D5C3A]">Your next favorite pet care connection</p>
      <h3 className="mt-2 text-xl font-black text-[#103F30]">{cta}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-600">{profileOnly?"Open your camera and scan to explore this SitGuru profile or community.":"Open your camera and scan to see the profile and booking options."}</p>
      <a href={qrHref} target="_blank" rel="noopener noreferrer" aria-label="Open full-size QR code" className="mx-auto mt-3 block w-full max-w-[400px] rounded-xl bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700">
        {failed!==qrHref?<img src={qrHref} width={640} height={640} loading="eager" decoding="async" onError={()=>setFailed(qrHref)} alt={cta+" — scannable SitGuru QR code"} className="block h-auto w-full bg-white"/>:<span className="block p-6 text-sm font-semibold text-slate-700" role="status">QR temporarily unavailable. Tap to open or refresh the page.</span>}
      </a>
      <a href={qrHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-3 text-sm font-bold text-[#0D5C3A] underline underline-offset-4">Tap to enlarge QR code</a>
    </section>
  );
}
