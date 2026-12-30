import { ExternalLink, FolderOpen, Users } from "lucide-react";
import { isSitGuruWorkEmail, sitguruGrowthTeamsChannelLinks, sitguruTeamsHref } from "@/lib/admin/growth/teams-access";
import { sitguruSharePointFolderHref, SITGURU_SHAREPOINT_FOLDERS } from "@/lib/admin/growth/sharepoint-files";

export default function TeamsCollaborationLinks({ email, audience }: { email: string | null; audience: "manager" | "intern" }) {
  const workAccount = isSitGuruWorkEmail(email);
  const channels = sitguruGrowthTeamsChannelLinks(audience === "manager" ? email : null);
  const semester = SITGURU_SHAREPOINT_FOLDERS.find((item) => item.id === "interns-spring-2027");

  return (
    <section className="space-y-3 rounded-2xl border border-violet-100 bg-white p-4 shadow-sm sm:p-5" aria-label="Microsoft 365 collaboration">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-black text-[#0F2744]"><Users size={20} className="text-violet-700" /> Microsoft 365 Collaboration</h2>
          <p className="mt-1 text-sm font-medium text-slate-600">Discuss in Teams, save approved shared work in SharePoint, and keep official records in SitGuru.</p>
        </div>
        <a href={sitguruTeamsHref()} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white">Open business Teams <ExternalLink size={15} /></a>
      </div>
      {!workAccount ? (
        <p className="rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">Microsoft access requires an approved work account or guest invitation. Ask your manager to confirm your membership. You can continue your assignments in SitGuru.</p>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {channels.map((channel) => (
          <a key={channel.id} href={channel.href} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-violet-100 bg-violet-50 p-3 hover:border-violet-300">
            <span className="flex items-center justify-between gap-2 font-bold text-violet-950">{channel.label}<ExternalLink size={14} className="shrink-0" /></span>
            <span className="mt-1 block text-xs font-medium leading-5 text-slate-600">{channel.detail}{!channel.configured ? " Open the workspace and select this channel." : ""}</span>
          </a>
        ))}
        {semester ? (
          <a href={sitguruSharePointFolderHref(semester)} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-sky-100 bg-sky-50 p-3 hover:border-sky-300">
            <span className="flex items-center gap-2 font-bold text-sky-950"><FolderOpen size={16} /> Spring 2027 shared archive <ExternalLink size={14} className="ml-auto shrink-0" /></span>
            <span className="mt-1 block text-xs font-medium leading-5 text-slate-600">Orientation, campaigns, research, and approved academic and playbook contributions.</span>
          </a>
        ) : null}
      </div>
      <p className="text-xs text-slate-600">Microsoft enforces channel and file access. Do not store payroll, private evaluations or personal academic records in shared channels.</p>
    </section>
  );
}
