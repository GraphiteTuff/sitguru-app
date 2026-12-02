import AffiliateIntakeWorkspace from "@/components/affiliates/AffiliateIntakeWorkspace";

export const dynamic = "force-dynamic";

export default function AdminAffiliatesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <AffiliateIntakeWorkspace portal="admin" searchParams={searchParams} />;
}
