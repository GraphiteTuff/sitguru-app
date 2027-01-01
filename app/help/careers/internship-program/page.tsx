import { TrustFramework } from "@/components/sitguru/CorporateIdentity";
import type { Metadata } from "next";
import Link from "next/link";
import HelpArticleChrome from "@/components/help/HelpArticleChrome";
import { HelpFaqList } from "@/components/help/HelpFaqList";
import { internshipFaqs } from "@/lib/help/content";

export const metadata: Metadata = {
  title: "SitGuru Internship Program",
  description:
    "How the SitGuru internship works: remote project work, school credit, hours, and how students at any college apply.",
};

export default function InternshipProgramHelpPage() {
  return (
    <HelpArticleChrome
      eyebrow="Careers & Internships"
      title="SitGuru Internship Program"
      summary="Spring 2027 internships are unpaid and offered for academic credit only. Students gain remote, supervised, project-based experience with approval from their college or university."
      backHref="/help/careers"
      backLabel="Back to Careers & Internships"
      jumps={[
        {
          href: "/careers/social-media-community-growth-intern",
          label: "Spring 2027 posting",
        },
        { href: "/careers#open-roles", label: "All openings" },
        { href: "/careers#internship-sessions", label: "Summer & Fall 2027 opportunities" },
        { href: "/help/careers/sitguru-careers", label: "Company careers" },
      ]}
    >
      <TrustFramework audience="intern" compact />
      <HelpFaqList items={internshipFaqs} />
      <section className="rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:p-5">
        <h2 className="font-extrabold text-sky-950">Planning for Summer or Fall 2027?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-700">Summer and Fall 2027 will emphasize campus growth, social media, community growth and business development, with optional supervised local promotion. Students may propose senior capstone, practicum or academic internship projects. School approval and placement availability are required.</p>
        <Link href="/careers#internship-application" className="mt-3 inline-flex min-h-12 items-center justify-center rounded-xl bg-sky-800 px-4 text-sm font-extrabold !text-white hover:bg-sky-900">Choose a semester &amp; apply</Link>
      </section>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          href="/careers/social-media-community-growth-intern"
          className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#0D5C3A] px-4 text-sm font-extrabold text-white hover:bg-[#09462c]"
        >
          View internship posting
        </Link>
        <Link
          href="/careers#internship-application"
          className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-emerald-200 bg-white px-4 text-sm font-extrabold text-emerald-950 hover:bg-emerald-50"
        >
          Internship application
        </Link>
      </div>
    </HelpArticleChrome>
  );
}
