import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MapPin, MessageCircle, Heart, Megaphone, CalendarDays, QrCode, Smartphone, GraduationCap, UsersRound } from "lucide-react";
export const metadata: Metadata = {
  title: { absolute: "Why Choose SitGuru? | Local Pet Care & Independent Pet Sitters" },
  keywords: ["SitGuru","Rover alternative","Wag alternative","independent pet sitters","independent pet care professionals","local pet care"],
  description: "Find local pet care or grow as an independent pet care professional with SitGuru. Dedicated growth teams, PawReport Live and advanced technology that is simple to use.",
  alternates: { canonical: "/why-sitguru" },
  openGraph: { title: "Why Choose SitGuru?", description: "Local care. Real connections. Independent Gurus.", url: "/why-sitguru", images: ["/social-preview-v1.png"] },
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
 [CalendarDays,"Your services. Your decisions.","Choose your services, rates, availability, service area and booking requests."],
 [QrCode,"Your professional presence","Showcase your experience and services on a public Guru profile. Share your profile link and QR code."],
 [Smartphone,"Advanced technology. Simple to use.","Manage profiles, bookings, messages, PawReports and eligible payouts in one place."],
 [GraduationCap,"Guidance at every step","Explore the Guru Success Center, optional Guru Academy training and Scout, our AI companion."],
 [UsersRound,"A community behind you","Create a free Guru profile application and build connections with Pet Parents, Gurus, Ambassadors and partners."],
] as const;
const colors = ["bg-emerald-100 text-emerald-900","bg-sky-100 text-sky-900","bg-violet-100 text-violet-900","bg-rose-100 text-rose-900","bg-amber-100 text-amber-950","bg-teal-100 text-teal-900"];
function Cards({items}:{items: readonly (readonly [typeof MapPin,string,string])[]}) {
 return <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map(([Icon,title,body],i)=><article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className={"mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl "+colors[i%colors.length]}><Icon size={24} aria-hidden="true"/></div><h3 className="text-lg font-extrabold !text-slate-950">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{body}</p></article>)}</div>;
}
const comparison = [
 ["Getting started","Free account and Guru profile application; approval required","$49–$79 profile review charge, depending on location","Application charge varies by state; background screening","Setup costs vary"],
 ["Setting rates","Gurus choose their rates and schedules","Sitters set their own rates","Caregivers set rates; typical bid ranges apply","Choose your own rates and schedule"],
 ["Growing your client base","Dedicated growth team, local outreach, Ambassadors and shareable Guru profiles","Marketplace tools, marketing and promotions","Marketplace discovery and optional paid Wag! Pro","Manage your own marketing and referrals"],
] as const;
const faqs = [
 ["What is SitGuru?","SitGuru connects Pet Parents with independent pet care professionals called Gurus, with local discovery, booking tools and care updates."],
 ["Can I join if I already use Rover or Wag!?","Yes. Providers can use different ways to promote their services while following each platform’s terms and booking rules."],
 ["How does SitGuru help me get clients?","Our community growth team and Ambassadors work to introduce Gurus to prospective clients through outreach, partnerships and digital promotion. Bookings and earnings are not guaranteed."],
 ["Is it free to join?","Creating a Pet Parent account or applying to become a Guru is free. Paid care and applicable booking charges, taxes and other costs are separate."],
 ["What is PawReport Live?","Stay connected during eligible care services through photos, notes and walk updates shared by your Guru."],
] as const;
const schema = {"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":"Why Choose SitGuru?","url":"https://www.sitguru.com/why-sitguru"},{"@type":"FAQPage",mainEntity:faqs.map(([name,text])=>({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text}}))}]};

export default function WhySitGuruPage(){
 return <div className="overflow-x-clip bg-[#f8fbfa] text-slate-900">
<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
 <section className="border-b border-emerald-100 bg-gradient-to-br from-[#e9f9ef] via-white to-[#e7f4ff]">
 <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
 <nav aria-label="Breadcrumb" className="text-sm text-slate-600"><Link href="/">Home</Link> / <span aria-current="page">Why Choose SitGuru?</span></nav>
 <div className="grid items-center gap-8 py-9 sm:py-14 lg:grid-cols-2">
 <div><p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">Trusted Pet Care. Simplified.</p><h1 className="mt-4 text-4xl font-extrabold tracking-tight !text-[#0b3025] sm:text-6xl">Why Choose SitGuru?</h1><p className="mt-4 text-2xl font-extrabold leading-tight text-emerald-800">Local care. Real connections. Independent Gurus.</p><p className="mt-5 text-lg leading-8 text-slate-700">We bring Pet Parents and independent pet care professionals together. Our dedicated teams help Gurus connect with more clients, while our advanced, easy-to-use technology makes pet care simpler. People and pets come first.</p><div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap"><Link href={signup} className={primary}>Join the Pack <ArrowRight size={18}/></Link><Link href="/find-care" className={secondary}>Find Care</Link><Link href="/become-a-guru" className={secondary}>Become a Guru</Link></div></div>
 <div className="rounded-[2rem] bg-white p-3 shadow-xl ring-1 ring-emerald-100"><div className="relative aspect-[25/14] overflow-hidden rounded-[1.5rem]"><Image src="/images/why-sitguru/dog-walking.webp" alt="A smiling woman walking her dog outdoors" fill priority sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover"/></div><p className="p-4 text-center font-extrabold text-emerald-950">Real people. Real support.</p></div>
 </div></div></section>
 <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
 <section id="pet-parents"><p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">For Pet Parents</p><h2 className="mt-2 text-3xl font-extrabold">Care that feels closer to home.</h2><Cards items={parents}/><Link href="/find-care" className={"mt-6 "+primary}>Find My Guru</Link></section>
 <section id="gurus" className="rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-[#e9f9ef] via-white to-[#eff4ff] p-5 sm:p-8"><p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">For independent pet care professionals</p><h2 className="mt-2 text-3xl font-extrabold">You deserve more than a listing.</h2><p className="mt-4 leading-7 text-slate-700">You care for pets. We help people find you. Our team works to support client discovery, without guaranteeing bookings or earnings.</p><Cards items={gurus}/><div className="mt-6 flex flex-wrap gap-3"><Link href="/become-a-guru" className={primary}>Start Your Guru Journey</Link><Link href="/contact" className={secondary}>Connect With Our Team</Link></div></section>
 <section className="rounded-2xl border border-emerald-100 bg-white p-6"><h2 className="text-3xl font-extrabold">Find care that fits your budget.</h2><p className="mt-4 leading-7 text-slate-600">Creating a Pet Parent account is free. Independent Gurus choose their own rates. Compare local services and review the full booking total before confirming. Availability and charges vary.</p><Link href="/find-care" className={"mt-6 "+primary}>Explore Local Care</Link></section>
 <section id="compare" className="scroll-mt-28"><p className="text-xs font-extrabold uppercase tracking-widest text-emerald-800">Compare your options</p><h2 className="mt-2 text-3xl font-extrabold">SitGuru vs. Rover vs. Wag!</h2><p className="mt-4 text-slate-600">Find the option that fits your needs, including offering pet care independently.</p><div className="mt-6 grid gap-4">{comparison.map(([topic,...values])=><article key={topic} className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><h3 className="bg-slate-50 p-4 text-base font-extrabold">{topic}</h3><dl className="grid gap-px bg-slate-100 sm:grid-cols-2 lg:grid-cols-4">{values.map((value,i)=><div key={i} className={"p-4 "+(i===0?"bg-emerald-50 text-emerald-950":"bg-white text-slate-700")}><dt className="font-extrabold">{["SitGuru","Rover","Wag!","Independent care"][i]}</dt><dd className="mt-2 text-sm leading-6">{value}</dd></div>)}</dl></article>)}</div><p className="mt-4 text-xs leading-6 text-slate-600">U.S. comparison reviewed December 10, 2026. Charges and features may change. No guarantee of savings or exclusive features. Sources: <a className="underline" href="https://support.rover.com/hc/en-us/articles/203062400-Is-Rover-free">Rover account and provider costs</a>, <a className="underline" href="https://support.rover.com/hc/en-us/articles/207960126-How-much-does-it-cost-to-book-a-sitter-or-dog-walker">Rover rates</a>, <a className="underline" href="https://support.wagwalking.com/en_us/how-do-i-sign-up-as-a-pet-caregiver-pcg-SynZKfHXc">Wag! sign-up</a> and <a className="underline" href="https://support.wagwalking.com/en_us/what-is-wag-pro-ryMokZ08h">Wag! Pro</a>. SitGuru is not affiliated with Rover or Wag!.</p></section>
<section className="rounded-2xl border border-emerald-100 bg-white p-6 sm:p-8"><h2 className="text-3xl font-extrabold">Don’t just find your next booking. Build lasting connections.</h2><p className="mt-4 max-w-3xl leading-7 text-slate-600">Stay independent while using SitGuru’s technology, marketing support and community connections. Whether you already care for pets professionally or are just starting out, you choose how you work.</p><Link href="/become-a-guru" className={"mt-6 "+primary}>Explore Guru Tools</Link></section>
<section id="faq" className="scroll-mt-28"><h2 className="text-3xl font-extrabold">Frequently asked questions</h2><div className="mt-6 grid gap-4 md:grid-cols-2">{faqs.map(([q,a])=><article key={q} className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="text-lg font-extrabold">{q}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{a}</p></article>)}</div></section>
<section data-brand-green className="rounded-[2rem] bg-[#0D5C3A] p-6 text-center sm:p-12"><h2 className="text-4xl font-extrabold !text-white">Join the Pack</h2><p className="mx-auto mt-4 max-w-2xl leading-7 !text-emerald-50">Find care that feels right for your pets or grow your client base as an independent Guru with SitGuru.</p><div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><Link href={signup} className={secondary}>Join as a Pet Parent</Link><Link href="/become-a-guru" className={secondary}>Join as a Guru</Link></div></section>
 </div></div>;
}
