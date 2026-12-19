import Link from "next/link";
import type { Metadata } from "next";
import { directoryLocations, LOCAL_SERVICES, localGurus, localPath } from "@/lib/seo/local-care";
import { PRIORITY_MARKET_SLUGS, publicPageMetadata } from "@/lib/seo/site-seo";
import { US_STATES } from "@/lib/seo/us-locations";
import { loadSeoGuruDirectory } from "@/lib/gurus/public-search-server";
export const dynamic="force-dynamic";
export const metadata: Metadata = publicPageMetadata("/pet-care", "Find Local Pet Care by City & State", "Discover local pet sitters, dog walkers, drop-in visits, boarding and daycare across the US. Explore published Pet Guru profiles in PA, NJ and beyond.");
export default async function Page(){
 const gurus=await loadSeoGuruDirectory(),locations=directoryLocations(gurus);
 const priorityMarkets = PRIORITY_MARKET_SLUGS.flatMap(slug => locations.filter(location => location.slug === slug && localGurus(gurus, LOCAL_SERVICES[0], location).length > 0));
 const regionalStates = locations.filter(location => location.statewide && ["PA", "NJ"].includes(location.state) && localGurus(gurus, LOCAL_SERVICES[0], location).length > 0);
 return <main className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
  <section className="rounded-[2rem] border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-6 sm:p-10">
   <p className="text-xs font-black uppercase tracking-widest text-emerald-800">SitGuru · Nationwide pet care</p>
   <h1 className="mt-3 text-4xl font-extrabold text-slate-900">Find pet care across the United States</h1>
   <p className="mt-4 max-w-3xl text-lg text-slate-700">SitGuru supports all 50 states and Washington, DC. Browse published local Guru profiles or search your own city or ZIP code. Provider availability varies by location and service.</p>
   <Link href="/search" className="mt-5 inline-flex rounded-full bg-emerald-700 px-6 py-3 font-bold text-white">Search by city or ZIP</Link>
  </section>
  {(priorityMarkets.length > 0 || regionalStates.length > 0) && <section className="mt-8 rounded-2xl border border-emerald-100 bg-white p-6" aria-labelledby="regional-care-heading">
    <h2 id="regional-care-heading" className="text-2xl font-bold text-slate-900">Explore pet care in Pennsylvania and New Jersey</h2>
    <p className="mt-2 text-slate-600">Browse published profiles in our regional markets, including Bucks County and nearby communities as availability allows.</p>
    <div className="mt-4 flex flex-wrap gap-3">{[...regionalStates, ...priorityMarkets].map(location => <Link key={location.slug} href={localPath(LOCAL_SERVICES[0], location)} className="rounded-full border border-emerald-200 px-4 py-2 font-semibold text-emerald-800">{location.name}</Link>)}</div>
  </section>}
  <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{US_STATES.map(([state,name])=>{
   const statewide=locations.find(l=>l.state===state&&l.statewide)!;
   const count=localGurus(gurus,LOCAL_SERVICES[0],statewide).length;
   const cities=locations.filter(l=>l.state===state&&!l.statewide&&localGurus(gurus,LOCAL_SERVICES[0],l).length>0);
   return <section key={state} className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
    <h2 className="text-xl font-bold text-slate-900">{name}</h2>
    <p className="mt-1 text-sm font-medium text-slate-600">{count?count+" published Guru profile"+(count===1?"":"s"):"No published profiles in this directory yet."}</p>
    {count>0?<><Link className="mt-3 inline-flex font-bold text-emerald-800 underline underline-offset-4" href={localPath(LOCAL_SERVICES[0],statewide)}>Explore {name}</Link><div className="mt-3 space-y-2">{cities.map(l=><div key={l.slug}><Link href={localPath(LOCAL_SERVICES[0],l)} className="text-sm font-semibold text-slate-900 underline underline-offset-4">{l.name}</Link><div className="mt-1 flex flex-wrap gap-2">{LOCAL_SERVICES.slice(1).filter(s=>localGurus(gurus,s,l).length>0).map(s=><Link key={s.path} href={localPath(s,l)} className="text-xs font-semibold text-emerald-800">{s.title}</Link>)}</div></div>)}</div></>:<Link className="mt-3 inline-flex text-sm font-bold text-blue-800" href={"/search?state="+state}>Search {name}</Link>}
   </section>;
  })}</div>
 </main>;
}
