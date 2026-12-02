import Link from "next/link";

const partnerPrograms = [
  { href: "/partners/local", title: "Local Partner Program", description: "For pet businesses, wellness providers, rescues, and neighborhood organizations." },
  { href: "/partners/national", title: "National & Brand Partners", description: "For brands and multi-location organizations exploring larger campaigns or sponsorships." },
  { href: "/partners/ambassadors", title: "Ambassador Program", description: "For Gurus, students, and community advocates who want to represent SitGuru." },
] as const;

const affiliateProgram = { href: "/affiliates", title: "Affiliate & Publisher Program", description: "For pet directories, publishers, creators, and businesses with a relevant audience." };

export function getPartnerPrograms(showAffiliateEnrollment: boolean) {
  return showAffiliateEnrollment ? [...partnerPrograms, affiliateProgram] : partnerPrograms;
}

export function RelatedPartnerPrograms({ current }: { current: string }) {
  return (
    <nav aria-label="More partner programs" className="mx-auto flex max-w-7xl flex-wrap gap-2 px-5 pb-10 sm:px-8 lg:px-10">
      <Link href="/partners" className="rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-[#0D5C3A] hover:bg-emerald-50">Partner Network</Link>
      {partnerPrograms.filter(program => program.href !== current).map(program => (
        <Link key={program.href} href={program.href} className="rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-[#0D5C3A] hover:bg-emerald-50">{program.title}</Link>
      ))}
    </nav>
  );
}
