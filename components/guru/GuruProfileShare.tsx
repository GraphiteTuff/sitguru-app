"use client";

import Link from "next/link";
import SocialCardActions from "@/components/social/SocialCardActions";
import { guruCardPathFromUrl, guruMeetCta } from "@/lib/social-cards/metadata";
import { useState } from "react";

export default function GuruProfileShare({
  name,
  location,
  photo,
  services,
  url,
  qrHref,
  perksHref,
}: {
  name: string;
  location: string;
  photo?: string | null;
  services: string[];
  url: string;
  qrHref?: string;
  perksHref: string;
}) {
  const [message, setMessage] = useState("");
  const [failedCard, setFailedCard] = useState("");
  const cardHref = guruCardPathFromUrl(url);
  const showPoster = Boolean(cardHref && failedCard !== cardHref);
  const title = `Meet ${name} on SitGuru`;
  const button = "inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-200 px-4 text-center text-sm font-bold text-[#0D5C3A] hover:bg-emerald-50";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Profile link copied.");
    } catch {
      setMessage("Select and copy the profile link below.");
    }
  }

  async function share() {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage("Sharing is unavailable. You can copy the link instead.");
      }
    }
  }

  return (
    <section id="share-guru-profile" className="mt-4 scroll-mt-28 overflow-hidden rounded-[1.75rem] border border-emerald-100 bg-white shadow-sm" aria-label={`Share ${name}'s profile`}>
      {showPoster ? (
        <div className="bg-[#f3f8ea] p-4 sm:p-6">
          <h2 className="mb-3 text-center text-xl font-black text-[#103F30]">{title}</h2>
          {/* Use the exact same full-resolution image as email, text and social sharing. */}
          <img src={cardHref} width={1080} height={1350} loading="lazy"
            onError={()=>setFailedCard(cardHref)} alt={title+". "+location+". "+services.join(", ")+". "+guruMeetCta(name)}
            className="mx-auto block h-auto w-full max-w-[560px] rounded-2xl shadow-sm" />
        </div>
      ) : (
        <div className="space-y-3 bg-[#f3f8ea] p-5">
          <h2 className="text-xl font-black text-[#103F30]">{title}</h2>
          {photo?<img src={photo} alt="" className="max-h-56 w-auto rounded-2xl object-contain"/>:null}
          <p className="text-sm text-emerald-950">{location}</p>
          <ul className="flex flex-wrap gap-2">{services.map(service=><li key={service} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-950">{service}</li>)}</ul>
          {cardHref?<div role="status" className="rounded-xl border border-amber-200 bg-white p-3 text-sm text-slate-800">The promotional poster could not load. <button type="button" onClick={()=>setFailedCard("")} className="font-bold underline">Retry poster</button></div>:null}
        </div>
      )}
      <div className="border-t-4 border-lime-400 p-5 sm:p-6">
        <div className={qrHref && !showPoster ? "grid items-center gap-5 sm:grid-cols-[1fr_minmax(0,17rem)]" : ""}>
          <div className="min-w-0">
            <h3 className="text-xl font-black text-slate-950">{qrHref ? guruMeetCta(name) : "Share this Guru"}</h3>
            <p className="mt-1 font-medium text-slate-600">See services and booking options.</p>
          </div>
          {qrHref && !showPoster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrHref} width={640} height={640} loading="lazy" alt={`QR code for ${name}'s SitGuru profile`} className="mx-auto h-auto w-full max-w-[17rem] rounded-2xl border-[3px] border-lime-500 bg-white" />
          ) : null}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button type="button" onClick={() => void share()} className="min-h-12 rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white">Share profile link</button>
          <button type="button" onClick={() => void copyLink()} className={button}>Copy link</button>
          {qrHref ? <a href={qrHref} download="sitguru-profile-qr.png" className={button}>Download QR</a> : null}
        </div>
        <SocialCardActions imageHref={cardHref} title={title} url={url} location={location} services={services} showPreview={false} />
        <p className="mt-3 break-all text-sm text-slate-600">{url}</p>
        <p role="status" className="text-sm font-semibold text-emerald-800">{message}</p>
      </div>
      <div className="border-t border-emerald-100 bg-emerald-50 px-5 py-3">
        <Link href={perksHref} className="inline-flex min-h-12 items-center text-sm font-black text-[#0D5C3A] underline underline-offset-4">
          {perksHref === "/petperks" ? "Explore PetPerks" : "Share my PetPerks invite"}
        </Link>
      </div>
    </section>
  );
}
