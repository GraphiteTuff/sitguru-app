import AffiliateIntakeWorkspace from "@/components/affiliates/AffiliateIntakeWorkspace";

export const dynamic = "force-dynamic";

export default function ManagerAffiliatesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <AffiliateIntakeWorkspace portal="manager" searchParams={searchParams} />;
}
