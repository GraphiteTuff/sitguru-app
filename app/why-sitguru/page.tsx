import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MapPin, MessageCircle, Heart, Megaphone, CalendarDays, QrCode, Smartphone, GraduationCap, UsersRound } from "lucide-react";
export const metadata: Metadata = {
  title: "Why Choose SitGuru? | Local Pet Care & Independent Pet Sitters",
  description: "Find local pet care or grow your independent pet care business with SitGuru. Dedicated growth teams, PawReport Live and advanced technology that is simple to use.",
  alternates: { canonical: "/why-sitguru" },
  openGraph: { title: "Why Choose SitGuru?", description: "Local care. Real connections. Independent businesses.", url: "/why-sitguru", images: ["/social-preview-v1.png"] },
};
const signup = "/signup?role=pet_parent&next=/customer/dashboard";
const primary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D5C3A] px-5 py-3 font-extrabold !text-white hover:bg-[#09462c] focus-visible:outline-2 focus-visible:outline-offset-4";
const secondary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-5 py-3 font-extrabold !text-emerald-950 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-4";
const parents = [
 [MapPin,"Find local care","Explore independent Gurus, services and rates in your community."],
 [MessageCircle,"Connect directly","Discuss your pet’s routines and care needs through SitGuru Messenger."],
 [Smartphone,"Stay connected","Receive photos, notes and eligible walk updates through PawReport Live."],
 [Heart,"Build lasting relationships","Return to the Gurus you trust and organize your pet care in one place."],
] as const;
const gurus = [
 [Megaphone,"Dedicated teams helping you grow","Our community growth team and Ambassadors work to introduce independent Gurus to prospective clients through local outreach, partnerships and digital promotion."],
 [CalendarDays,"Your business. Your decisions.","Choose your services, rates, availability, service area and booking requests."],
 [QrCode,"Your professional presence","Showcase your experience and services on a public Guru profile. Share your profile link and QR code."],
 [Smartphone,"Advanced technology. Simple to use.","Manage profiles, bookings, messages, PawReports and eligible payouts in one place."],
 [GraduationCap,"Guidance at every step","Explore the Guru Success Center, optional Guru Academy training and Scout, our AI companion."],
 [UsersRound,"A community behind you","Create a free Guru profile application and build connections with Pet Parents, Gurus, Ambassadors and partners."],
] as const;
const colors = ["bg-emerald-100 text-emerald-900","bg-sky-100 text-sky-900","bg-violet-100 text-violet-900","bg-rose-100 text-rose-900","bg-amber-100 text-amber-950","bg-teal-100 text-teal-900"];
function Cards({items}:{items: readonly (readonly [typeof MapPin,string,string])[]}) {
 return <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map(([Icon,title,body],i)=><article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className={"mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl "+colors[i%colors.length]}><Icon size={24} aria-hidden="true"/></div><h3 className="text-lg font-extrabold !text-slate-950">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{body}</p></article>)}</div>;
}
export default function WhySitGuruPage(){
 return <div className="overflow-x-clip bg-[#f8fbfa] text-slate-900">
 <section className="border-b border-emerald-100 bg-gradient-to-br from-[#e9f9ef] via-white to-[#e7f4ff]">
 <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
 <nav aria-label="Breadcrumb" className="text-sm text-slate-600"><Link href="/">Home</Link> / <span aria-current="page">Why Choose SitGuru?</span></nav>
 <div className="grid items-center gap-8 py-9 sm:py-14 lg:grid-cols-2">
 <div><p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">Trusted Pet Care. Simplified.</p><h1 className="mt-4 text-4xl font-extrabold tracking-tight !text-[#0b3025] sm:text-6xl">Why Choose SitGuru?</h1><p className="mt-4 text-2xl font-extrabold leading-tight text-emerald-800">Local care. Real connections. Independent businesses.</p><p className="mt-5 text-lg leading-8 text-slate-700">We bring Pet Parents and independent pet care professionals together. With dedicated teams helping drive clients to their businesses and advanced technology that’s simple to use, SitGuru puts people and pets first.</p><div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap"><Link href={signup} className={primary}>Join the Pack <ArrowRight size={18}/></Link><Link href="/find-care" className={secondary}>Find Care</Link><Link href="/become-a-guru" className={secondary}>Become a Guru</Link></div></div>
 <div className="rounded-[2rem] bg-white p-3 shadow-xl ring-1 ring-emerald-100"><div className="relative aspect-[5/4] overflow-hidden rounded-[1.5rem]"><Image src="/images/pawreport/scout-on-trail.jpg" alt="Scout enjoying a walk on a trail" fill priority sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover"/></div><p className="p-4 text-center font-extrabold text-emerald-950">Real people. Real support.</p></div>
 </div></div></section>
 <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
 <section id="pet-parents"><p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">For Pet Parents</p><h2 className="mt-2 text-3xl font-extrabold">Care that feels closer to home.</h2><Cards items={parents}/><Link href="/find-care" className={"mt-6 "+primary}>Find My Guru</Link></section>
 <section id="gurus" className="rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-[#e9f9ef] via-white to-[#eff4ff] p-5 sm:p-8"><p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">For independent pet care professionals</p><h2 className="mt-2 text-3xl font-extrabold">Your business deserves more than a listing.</h2><p className="mt-4 leading-7 text-slate-700">You care for pets. We help people find you. Our team works to support client discovery, without guaranteeing bookings or earnings.</p><Cards items={gurus}/><div className="mt-6 flex flex-wrap gap-3"><Link href="/become-a-guru" className={primary}>Start Your Guru Journey</Link><Link href="/contact" className={secondary}>Connect With Our Team</Link></div></section>
 <section className="rounded-2xl border border-emerald-100 bg-white p-6"><h2 className="text-3xl font-extrabold">Find care that fits your budget.</h2><p className="mt-4 leading-7 text-slate-600">Creating a Pet Parent account is free. Independent Gurus choose their own rates. Compare local services and review the full booking total before confirming. Availability and charges vary.</p><Link href="/find-care" className={"mt-6 "+primary}>Explore Local Care</Link></section>
 <section data-brand-green className="rounded-[2rem] bg-[#0D5C3A] p-6 text-center sm:p-12"><h2 className="text-4xl font-extrabold !text-white">Join the Pack</h2><p className="mx-auto mt-4 max-w-2xl leading-7 !text-emerald-50">Find care that feels right for your pets or grow your independent pet care business with SitGuru.</p><div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><Link href={signup} className={secondary}>Join as a Pet Parent</Link><Link href="/become-a-guru" className={secondary}>Join as a Guru</Link></div></section>
 </div></div>;
}
