import Link from "next/link";
import type { Metadata } from "next";
import { US_STATES, nationwideLocations, LOCAL_SERVICES, localGurus, localPath } from "@/lib/seo/local-care";
import { loadSeoGuruDirectory } from "@/lib/gurus/public-search-server";
export const dynamic = "force-dynamic";
export const metadata:Metadata={title:"Nationwide Local Pet Care | SitGuru",description:"Explore SitGuru's nationwide pet care marketplace. Search any U.S. city and browse public Guru profiles where available.",alternates:{canonical:"https://www.sitguru.com/pet-care"}};
export default async function Page(){
 const gurus=await loadSeoGuruDirectory();
 const locations=nationwideLocations(gurus).map(location=>({location,services:LOCAL_SERVICES.filter(service=>localGurus(gurus,service,location).length>0)})).filter(l=>l.services.length>0);
 const states=Object.entries(US_STATES).sort((a,b)=>a[1].localeCompare(b[1]));
 const activeStates=states.filter(([code])=>locations.some(l=>l.location.state===code));
 return <main className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
  <section className="rounded-3xl border border-sky-100 bg-gradient-to-br from-blue-50 via-white to-emerald-50 p-5 sm:p-8">
   <p className="text-sm font-black uppercase tracking-widest text-blue-700">SitGuru · United States</p>
   <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900">Find pet care nationwide</h1>
   <p className="mt-3 max-w-3xl text-lg text-slate-600">SitGuru is a nationwide pet-care marketplace. Search any U.S. city or state. Published Guru listings and services depend on actual local availability.</p>
   <form action="/search" method="get" className="mt-6 grid items-end gap-3 sm:grid-cols-3"><label className="text-sm font-bold text-slate-800">City<input name="city" maxLength={80} placeholder="Enter any U.S. city" className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900"/></label><label className="text-sm font-bold text-slate-800">State<select name="state" required defaultValue="" className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900"><option value="" disabled>Choose a state</option>{states.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label><button type="submit" className="min-h-11 rounded-xl bg-blue-700 px-5 font-bold text-white">Search for care</button></form>
   <Link href="/search" className="mt-4 inline-flex text-sm font-bold text-blue-800 underline underline-offset-4">Browse all Gurus</Link>
  </section>
  <section className="mt-8"><h2 className="text-2xl font-black text-slate-900">Browse published local care by state</h2><p className="mt-2 text-sm text-slate-600">{activeStates.length} states or districts currently have eligible published city or regional listings. The directory expands automatically as new Gurus publish their profiles.</p>
   <div className="mt-4 flex flex-wrap gap-2">{states.map(([code,name])=>activeStates.some(([s])=>s===code)?<a key={code} href={"#state-"+code.toLowerCase()} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">{name}</a>:<Link key={code} href={"/search?state="+code} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">{name}</Link>)}</div>
  </section>
  {activeStates.map(([code,name])=><section id={"state-"+code.toLowerCase()} key={code} className="mt-9 scroll-mt-24"><h2 className="text-2xl font-black text-slate-900">{name}</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{locations.filter(l=>l.location.state===code).map(({location,services})=><article key={location.slug} className="rounded-2xl border border-emerald-100 bg-white p-5"><h3 className="text-lg font-bold text-slate-900">{location.name}</h3><div className="mt-3 flex flex-col gap-2">{services.map(service=><Link key={service.path} className="font-semibold text-emerald-800 underline underline-offset-4" href={localPath(service,location)}>{service.title}</Link>)}</div></article>)}</div></section>)}
  {!locations.length&&<p className="mt-6 rounded-2xl bg-slate-50 p-4 text-slate-700">No eligible published local listings are currently available. Search the marketplace or check back as the community grows.</p>}
  <section className="mt-10 rounded-2xl bg-blue-50 p-5"><h2 className="text-xl font-bold text-slate-900">Bring SitGuru to your community</h2><p className="mt-2 text-slate-700">Pet-care providers across the United States can join SitGuru and build a public profile. Pet Parents can explore services and confirm coverage directly with providers.</p><Link href="/become-a-guru" className="mt-4 inline-flex font-bold text-blue-800">Become a Guru</Link></section>
 </main>;
}
