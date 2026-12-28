import Image from "next/image";
import type { ReactNode } from "react";
import { INTERN_PORTAL_BRAND } from "@/lib/internship/intern-portal-nav";
import { INTERN_BANNER } from "@/lib/portal/desk-ui";

export default function InternHeroBanner({
  title,
  subtitle,
  icon,
  overlay = INTERN_PORTAL_BRAND.impactLine,
  imageSrc = INTERN_BANNER,
  scriptLines,
}: {
  title: string;
  subtitle: string;
  icon?: ReactNode;
  overlay?: string;
  imageSrc?: string;
  scriptLines?: string[];
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-sky-50 to-emerald-50 shadow-sm">
      <div className="flex items-center gap-3 p-4 sm:p-6">
        {icon ? <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-700 shadow-sm">{icon}</span> : null}
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-2xl font-black tracking-tight text-[#0F2744] sm:text-3xl">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm font-medium leading-6 text-slate-700">{subtitle}</p>
        </div>
        <div className="relative hidden h-20 w-32 shrink-0 overflow-hidden rounded-xl sm:block">
          <Image src={imageSrc} alt="" fill className="object-cover object-[center_40%]" sizes="128px" />
        </div>
        <span className="sr-only">{scriptLines?.join(" ") || overlay}</span>
      </div>
    </section>
  );
}
