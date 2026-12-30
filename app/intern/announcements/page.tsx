import { sitguruTeamsChannelHref } from "@/lib/admin/growth/teams-access";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadViewedIntern } from "@/lib/internship/intern-portal-view";
import { loadInbox } from "@/lib/announcements/server";
import AnnouncementInbox from "@/components/announcements/AnnouncementInbox";
export const dynamic="force-dynamic";
export default async function InternAnnouncementsPage({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){
 const access=await requireGrowthWorkplace("intern");if(!access.ok)return access.ui;
 const viewed=await loadViewedIntern(searchParams);if(!viewed.intern)return <p className="rounded-2xl bg-white p-5">Announcements require a linked intern account.</p>;
 return <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-100 bg-white p-4"><p className="text-sm font-medium text-slate-600">Official announcements and acknowledgments stay in SitGuru.</p><a href={sitguruTeamsChannelHref("announcements")} target="_blank" rel="noopener noreferrer" className="font-bold text-violet-800">Open Teams Announcements →</a></div><AnnouncementInbox {...await loadInbox("intern",viewed.intern.id)} kind="intern" preview={viewed.preview||access.actor.kind!=="intern"}/></div>;
}
