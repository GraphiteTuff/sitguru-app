import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_CONFIG } from "@/lib/config/site";
import { directoryLocations, resolveDirectoryLocation, LOCAL_SERVICES, localGurus, localPath, localSearchHref, type DirectoryGuru, type LocalLocation, type LocalService } from "@/lib/seo/local-care";
import { loadSeoGuruDirectory } from "@/lib/gurus/public-search-server";

export type LocalCareParams = {params: Promise<{location:string}>};
function resolve(servicePath: string, locationSlug: string, directory:DirectoryGuru[]): {service:LocalService;location:LocalLocation} {
  const service = LOCAL_SERVICES.find(s => s.path === servicePath);
  const location = resolveDirectoryLocation(locationSlug,directory);
  if (!service || !location) notFound();
  return {service,location};
}
export async function localCareMetadata(servicePath:string, {params}: LocalCareParams): Promise<Metadata> {
  const directory=await loadSeoGuruDirectory();
  const {service,location}=resolve(servicePath,(await params).location,directory);
  const gurus=localGurus(directory,service,location);
  const url = SITE_CONFIG.productionOrigin + localPath(service,location);
  const title = service.title + " in " + location.name;
  const description = service.description + " Explore public SitGuru profiles in " + location.name + " and contact providers about availability.";
  return {title,description,alternates:{canonical:url},robots:{index:gurus.length>0,follow:true},
    openGraph:{title:title+" | SitGuru",description,url,type:"website",siteName:"SitGuru"},
    twitter:{card:"summary",title,description}};
}

export async function LocalCarePage({servicePath,params}: LocalCareParams & {servicePath:string}) {
  const directory=await loadSeoGuruDirectory();
  const {service,location}=resolve(servicePath,(await params).location,directory);
  const gurus = localGurus(directory,service,location);
  const related = LOCAL_SERVICES.filter(s => s.path!==service.path && localGurus(directory,s,location).length>0);
  const nearby=directoryLocations(directory).filter(l=>l.slug!==location.slug&&l.state===location.state&&!l.region&&localGurus(directory,service,l).length>0).slice(0,24);
  const url = SITE_CONFIG.productionOrigin+localPath(service,location);
  const title=service.title+" in "+location.name;
  const schema={"@context":"https://schema.org","@type":"CollectionPage",name:title,url,mainEntity:{"@type":"ItemList",itemListElement:gurus.map((g,i)=>({"@type":"ListItem",position:i+1,name:g.name,url:SITE_CONFIG.productionOrigin+"/guru/"+g.slug}))}};
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8 sm:py-14">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm font-semibold text-emerald-800">
        <Link href="/">Home</Link> <span aria-hidden="true"> / </span> <Link href="/pet-care">Local pet care</Link> <span aria-hidden="true"> / </span> {location.name}
      </nav>
      <section className="rounded-[2rem] bg-gradient-to-br from-emerald-50 via-white to-sky-100 p-6 sm:p-10 border border-emerald-100">
        <p className="text-sm font-bold uppercase tracking-wide text-emerald-800">SitGuru · Local care</p>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-700">{service.description} Compare public Guru profiles, ask about availability and find the right fit for your pets.</p>
        <Link className="mt-6 inline-flex rounded-full bg-emerald-700 px-6 py-3 font-bold text-white hover:bg-emerald-800" href={localSearchHref(service,location)}>Search for care</Link>
      </section>
      <section className="mt-9" aria-labelledby="local-gurus-heading">
        <h2 id="local-gurus-heading" className="text-2xl font-bold text-slate-900">Meet local Gurus</h2>
        <p className="mt-2 text-slate-600">{location.statewide ? "Showing published profiles across this state." : location.region ? "Showing public profiles in selected communities in this region." : "Showing public profiles listing this city as their service location."} Confirm exact coverage, current rates and availability with each provider.</p>
        {gurus.length ? <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gurus.map(g => <article key={g.slug} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Public Guru profile</p>
            <h3 className="mt-2 text-xl font-bold"><Link className="text-slate-900 hover:text-emerald-800" href={"/guru/"+g.slug}>{g.name}</Link></h3>
            <p className="mt-1 text-sm text-slate-600">{g.city}, {g.state}</p>
            {g.services.length>0 && <p className="mt-3 text-sm text-slate-700">{g.services.join(" · ")}</p>}
            <Link href={"/guru/"+g.slug} className="mt-4 inline-flex font-bold text-emerald-800 underline underline-offset-4">View services and profile</Link>
          </article>)}
        </div> : <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 text-slate-700">
          No matching published Guru profiles are listed here yet. You can still search nearby locations for other providers or check back as the community grows.
        </div>}
      </section>
      {related.length>0 && <section className="mt-9"><h2 className="text-xl font-bold text-slate-900">Other care in {location.name}</h2>
        <div className="mt-3 flex flex-wrap gap-3">{related.map(s=><Link key={s.path} className="rounded-full border border-emerald-200 px-4 py-2 font-semibold text-emerald-800" href={localPath(s,location)}>{s.title}</Link>)}</div></section>}
      {nearby.length>0 && <section className="mt-9"><h2 className="text-xl font-bold text-slate-900">Explore other locations in this state</h2>
        <div className="mt-3 flex flex-wrap gap-3">{nearby.map(l=><Link key={l.slug} className="rounded-full border border-emerald-200 px-4 py-2 font-semibold text-emerald-800" href={localPath(service,l)}>{l.name}</Link>)}</div></section>}
      <section className="mt-9 rounded-2xl bg-slate-50 p-6">
        <h2 className="text-xl font-bold text-slate-900">How to choose local care</h2>
        <p className="mt-3 text-slate-700">Review each Guru&apos;s services, ask about your pet&apos;s routine, confirm dates and coverage, and agree on pricing before requesting a booking. Visit the public profile for service details and available contact or booking options.</p>
        <Link href="/help" className="mt-3 inline-flex font-bold text-emerald-800">Visit the Help Center</Link>
      </section>
      {gurus.length>0 && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>}
    </main>
  );
}
