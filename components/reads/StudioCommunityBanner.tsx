import Link from "next/link";
import {ArrowRight,PawPrint} from "lucide-react";

type Props={title:string;description:string;href:string;label:string;secondary?:{href:string;label:string}};

/** Full-width copy above actions on phones; no zero-basis flex text columns. */
export default function StudioCommunityBanner({title,description,href,label,secondary}:Props){
 return <section data-reads-studio-cta className="rounded-2xl border border-white/15 bg-gradient-to-r from-[#5936a7] via-[#4c286e] to-[#ae395a] p-5 sm:p-6">
  <div data-reads-studio-cta-copy>
   <h2 className="flex items-start gap-2 text-xl font-black !text-white"><PawPrint aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0"/><span className="min-w-0">{title}</span></h2>
   <p className="mt-2 text-sm leading-6 !text-slate-100">{description}</p>
  </div>
  <div data-reads-studio-cta-actions>
   <Link href={href} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 py-2 text-center text-sm font-bold !text-[#522d81] focus-visible:outline focus-visible:outline-violet-200"><span>{label}</span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0"/></Link>
   {secondary&&<Link href={secondary.href} className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/35 px-4 py-2 text-center text-sm font-bold !text-white focus-visible:outline focus-visible:outline-violet-200">{secondary.label}</Link>}
  </div>
 </section>;
}
