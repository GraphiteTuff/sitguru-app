import InternDashboardPage from "@/components/internship/InternDashboardPage";
import { notFound } from "next/navigation";
import { schoolSlugFromDashboardSegment } from "@/lib/internship/named-dashboard";

export const dynamic = "force-dynamic";

export default async function NamedInternPage({ params, searchParams }: {
  params: Promise<{ school: string; student: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const named = await params;
  if (!schoolSlugFromDashboardSegment(named.school)) notFound();
  return <InternDashboardPage searchParams={searchParams} named={named} />;
}
