import InternDashboardPage from "@/components/internship/InternDashboardPage";

export const dynamic = "force-dynamic";

export default async function InternPortalPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  return <InternDashboardPage searchParams={searchParams} />;
}
