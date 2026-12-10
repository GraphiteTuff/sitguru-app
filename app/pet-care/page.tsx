import Link from "next/link";
import type { Metadata } from "next";
import { LOCAL_LOCATIONS, LOCAL_SERVICES, localGurus, localPath } from "@/lib/seo/local-care";
import { loadSeoGuruDirectory } from "@/lib/gurus/public-search-server";
export const dynamic = "force-dynamic";
export const metadata:Metadata={title:"Find Local Pet Care",description:"Explore SitGuru's public pet care directory by Pennsylvania city and service.",alternates:{canonical:"https://www.sitguru.com/pet-care"}};
export default async function Page(){
  const gurus=await loadSeoGuruDirectory();
  return <main className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
    <h1 className="text-4xl font-extrabold text-slate-900">Find local pet care</h1>
    <p className="mt-3 text-lg text-slate-600">Explore SitGuru by city and service. Listings depend on published Guru profiles and their declared services.</p>
    <Link href="/search" className="mt-5 inline-flex rounded-full bg-emerald-700 px-6 py-3 font-bold text-white">Search all Gurus</Link>
    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{LOCAL_LOCATIONS.map(location=>{
      const services=LOCAL_SERVICES.filter(service=>localGurus(gurus,service,location).length>0);
      return <section key={location.slug} className="rounded-2xl border border-emerald-100 bg-white p-5">
        <h2 className="text-xl font-bold text-slate-900">{location.name}</h2>
        {services.length ? <div className="mt-3 flex flex-col gap-2">{services.map(service=><Link key={service.path} className="font-semibold text-emerald-800 underline underline-offset-4" href={localPath(service,location)}>{service.title}</Link>)}</div> : <p className="mt-3 text-sm text-slate-500">No published profiles listed in this location yet.</p>}
      </section>;
    })}</div>
  </main>;
}
