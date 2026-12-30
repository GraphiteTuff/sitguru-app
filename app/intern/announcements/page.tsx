import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadViewedIntern } from "@/lib/internship/intern-portal-view";
import { loadInbox } from "@/lib/announcements/server";
import AnnouncementInbox from "@/components/announcements/AnnouncementInbox";
export const dynamic="force-dynamic";
export default async function InternAnnouncementsPage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){
 const access=await requireGrowthWorkplace("intern");if(!access.ok)return access.ui;
 const viewed=await loadViewedIntern(searchParams);if(!viewed.intern)return <p className="rounded-2xl bg-white p-5">Announcements require a linked intern account.</p>;
 return <AnnouncementInbox {...await loadInbox("intern",viewed.intern.id)} kind="intern" preview={viewed.preview||access.actor.kind!=="intern"}/>;
}
