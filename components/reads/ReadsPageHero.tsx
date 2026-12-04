import Image from "next/image";
import { BookOpen, Headphones, Newspaper, Video, Users, Heart, PawPrint, Handshake, Sparkles } from "lucide-react";
import { READS_HERO_IMAGE, READS_PODCAST_HERO_IMAGE } from "@/lib/reads/constants";
const icons={overview:BookOpen,books:BookOpen,magazines:Newspaper,podcasts:Headphones,videos:Video,authors:Users,"team-picks":Sparkles,"guru-picks":PawPrint,"pet-parent-picks":Heart,partner:Handshake};
export default function ReadsPageHero({kind,title,description,eyebrow}:{kind:keyof typeof icons;title:string;description:string;eyebrow?:string}){
 const podcast=kind==="podcasts"; const Icon=icons[kind];
 return <section className={"relative isolate overflow-hidden "+(podcast?"bg-[#32115C]":"bg-[#102417]")} aria-label={title}>
   <Image src={podcast?READS_PODCAST_HERO_IMAGE:READS_HERO_IMAGE} alt="" fill priority sizes="100vw" className="object-cover object-[72%_40%] opacity-50"/>
   <div className={"absolute inset-0 "+(podcast?"bg-gradient-to-r from-[#2E1065] via-[#4C1D95]/90 to-[#7C3AED]/15":"bg-gradient-to-r from-[#102417] via-[#102417]/95 to-[#166534]/20")}/>
   <div className="relative mx-auto flex min-h-[138px] max-w-7xl items-center gap-4 px-4 py-5 sm:min-h-[165px] sm:px-6 sm:py-7 lg:px-8">
    <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/10 text-white sm:grid"><Icon className="h-7 w-7"/></span>
    <div className="max-w-[78%] sm:max-w-2xl">
      {eyebrow&&<p className={"text-[10px] font-bold uppercase tracking-[.18em] "+(podcast?"!text-violet-200":"!text-[#CFE6D5]")}>{eyebrow}</p>}
      <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight !text-white sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-xl text-sm font-medium leading-5 !text-white/95 sm:text-base sm:leading-6">{description}</p>
    </div>
   </div>
 </section>;
}
