import Link from "next/link";
import { redirect } from "next/navigation";
import CommunityStudioBoard from "@/components/community-studio/CommunityStudioBoard";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadCommunityWorkspace } from "@/lib/community-studio/actions";

export const dynamic = "force-dynamic";

export default async function AdminCommunityStudioPage() {
  const access = await requireGrowthWorkplace("admin");
  if (!access.ok) return access.ui;
  if (!access.actor.isSuperUser) redirect("/manager/community-studio");
  const workspace = await loadCommunityWorkspace("manager");
  return (
    <div className="space-y-5">
      <nav aria-label="Community outreach tools" className="grid gap-3 sm:grid-cols-2">
        <Link href="/admin/growth/guru-match" className="rounded-2xl border border-blue-100 bg-blue-50 p-4 font-black text-blue-900">Guru Match &amp; Share</Link>
        <Link href="/admin/growth/event-match" className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 font-black text-emerald-900">Event Match &amp; Share</Link>
      </nav>
      <CommunityStudioBoard workspace={workspace} />
    </div>
  );
}
