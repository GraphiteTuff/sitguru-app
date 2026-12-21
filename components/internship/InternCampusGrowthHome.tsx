import Link from "next/link";
import { GraduationCap } from "lucide-react";
import DeskPageHero from "@/components/manager/DeskPageHero";
import { InternName } from "@/components/portal/PersonFace";
import { DESK_UI } from "@/lib/portal/desk-ui";
import {
  CAMPUS_CHANNELS,
  CAMPUS_GROWTH_PRINCIPLE,
  CAMPUS_LEAD_TYPES,
  CAMPUS_OPPORTUNITY_TYPES,
  CAMPUS_TARGETS,
  campusApprovalView,
  campusExecutionAllowed,
} from "@/lib/internship/campus-growth";
import { saveCampusLead, saveCampusLink, saveCampusOpportunity, saveCampusResult } from "@/lib/internship/campus-growth-actions";
import type { CampusCard, CampusLead, CampusLink, CampusMission, CampusOpportunity, CampusResult, CampusSourceHealth } from "@/lib/internship/campus-growth-data";
import { campusQuestProgress } from "@/lib/internship/campus-quests";
import CampusQuestBoard from "@/components/internship/CampusQuestBoard";
import CampusIdeaDeck from "@/components/internship/CampusIdeaDeck";
import CampusLinkShareCard from "@/components/internship/CampusLinkShareCard";
import InternAutosaveForm from "@/components/internship/InternAutosaveForm";

export default function InternCampusGrowthHome({
  card,
  opportunities,
  leads,
  links,
  missions,
  results,
  sourceHealth,
  sourceIssues,
  eventMode = false,
  notice,
  error,
}: {
  card: CampusCard | null;
  opportunities: CampusOpportunity[];
  leads: CampusLead[];
  links: CampusLink[];
  missions: CampusMission[];
  results: CampusResult[];
  sourceHealth: CampusSourceHealth;
  sourceIssues: string[];
  eventMode?: boolean;
  notice: string;
  error: boolean;
}) {
  if (!card) {
    return (
      <div className={`${DESK_UI.card} p-6`}>
        <h1 className="text-2xl font-black text-[#0F2744]">Campus Growth</h1>
        <p className="mt-2 text-sm font-semibold text-slate-600">Your internship record needs a university before this workspace can open.</p>
      </div>
    );
  }
  const pending = opportunities.filter((row) => !campusExecutionAllowed(row.approval));

  return (
    <div className="space-y-4 pb-28 xl:pb-6">
      <DeskPageHero
        icon={<GraduationCap size={22} />}
        title="Campus Growth"
        subtitle="Help SitGuru learn how to grow responsibly in your campus and local community."
        banner="intern"
        quote={"Learn. Create.\nMake an impact.\nHappier pets.\nBrighter communities."}
      />
      <div id="campus-policy-form" className="scroll-mt-24 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs font-semibold leading-5 text-[#1D4ED8]">
        Follow your campus&apos;s published rules and ask Ava to document official permissions. Your university course requirements, assignments and formal internship hours remain separate from these optional Campus Quests.
      </div>
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-600">
        {card.campusName} · <InternName name={card.internName} src={card.avatarUrl} /> · Social Media & Community Growth Intern{card.semester ? ` · ${card.semester}` : ""}
      </p>
      <p className="rounded-2xl bg-[#F8FAFC] px-4 py-3 text-sm font-semibold leading-6 text-[#0F2744]">{CAMPUS_GROWTH_PRINCIPLE}</p>
      {notice ? <p className={`rounded-2xl px-4 py-3 text-sm font-bold ${error ? "bg-rose-50 text-rose-800" : "bg-[#ECFDF5] text-[#047857]"}`}>{notice}</p> : null}
      {sourceIssues.length ? <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold leading-6 text-amber-950">
        Some campus data is temporarily unavailable: {sourceIssues.join(", ")}. Badge progress and related counts are not estimated.
      </p> : null}
      <CampusQuestBoard progress={campusQuestProgress({card,opportunities,leads,links,missions,results,sourceHealth})} campusName={card.campusName} mode="intern" />

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Opportunities", sourceHealth.opportunities ? card.opportunities : "—"],
          ["Published missions", sourceHealth.missions ? card.activeCampaigns : "—"],
          ["QR scan events", sourceHealth.visits ? card.scans : "—"],
          ["Link visits", sourceHealth.visits ? card.visits : "—"],
          ["Leads researched", sourceHealth.leads ? card.leads : "—"],
          ["Reported Pet Parents", sourceHealth.results ? card.petParents : "—"],
          ["Reported Guru applications", sourceHealth.results ? card.guruApplications : "—"],
          ["Waiting on review", sourceHealth.opportunities ? pending.length : "—"],
        ].map(([label, value]) => (
          <article key={String(label)} className={`${DESK_UI.card} p-3`}>
            <p className="text-2xl font-black text-[#0F2744]">{value}</p>
            <p className="text-xs font-semibold text-slate-500">{label}</p>
          </article>
        ))}
      </section>

      {!eventMode ? <CampusIdeaDeck /> : null}

      {eventMode ? (
        <section className="grid gap-3">
          <h2 className="text-lg font-black text-[#0F2744]">Event toolkit</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {links.length ? links.map(link => (
              <CampusLinkShareCard key={link.id} link={link} visitsAvailable={sourceHealth.visits} showAtEvent/>
            )) : <p className="text-sm font-semibold text-slate-500">Create an approved tracking link before the event. QR scans are not verified registrations and do not pay Ambassador rewards.</p>}
          </div>
          <Link href="/intern/messages" className="rounded-2xl bg-[#EFF6FF] px-4 py-4 text-center text-sm font-black text-[#1D4ED8]">Request Ava help</Link>
        </section>
      ) : null}

      {!opportunities.length ? (
        <section className={`${DESK_UI.card} p-5`}>
          <h2 className="text-lg font-black text-[#0F2744]">Your Campus Growth workspace is ready.</h2>
          <p className="mt-2 text-sm font-semibold text-slate-600">Start by exploring one opportunity that could help SitGuru connect with your campus or surrounding community.</p>
          <a href="#add-opportunity" className="mt-3 inline-flex rounded-full bg-[#2563EB] px-4 py-2 text-sm font-bold !text-white">Explore Campus Opportunity</a>
        </section>
      ) : null}

      <section className="grid gap-3 lg:grid-cols-2">
        <div id="add-opportunity">
        <InternAutosaveForm storageKey={`sitguru-intern-draft:campus-opportunity:${card.internId}`} action={saveCampusOpportunity} className={`${DESK_UI.card} grid gap-2 p-4`} saveLabel="Save idea">
          <h2 className="font-black text-[#0F2744]">Add campus opportunity</h2>
          <input type="hidden" name="returnTo" value={eventMode ? "/intern/campus-growth/event" : "/intern/campus-growth"} />
          <input type="hidden" name="internId" value={card.internId} />
          <input type="hidden" name="campus" value={card.campusName} />
          <input name="title" required placeholder="Opportunity title" className="min-h-11 rounded-xl border px-3 text-sm" />
          <select name="type" className="min-h-11 rounded-xl border px-3 text-sm">{CAMPUS_OPPORTUNITY_TYPES.map((type) => <option key={type}>{type}</option>)}</select>
          <textarea name="description" rows={2} placeholder="What is the opportunity?" className="rounded-xl border px-3 py-2 text-sm" />
          <input name="sourceUrl" placeholder="Source link" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="contactName" placeholder="Contact name" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="contactOrganization" placeholder="Organization" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input type="date" name="happensOn" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="location" placeholder="Location" className="min-h-11 rounded-xl border px-3 text-sm" />
          <textarea name="rulesNotes" rows={2} placeholder="University rules you still need to confirm" className="rounded-xl border px-3 py-2 text-sm" />
          <button className="rounded-full bg-[#2563EB] px-4 py-2 text-sm font-bold !text-white">Submit idea to Ava</button>
        </InternAutosaveForm>
        </div>
        <div id="campus-leads-form">
        <InternAutosaveForm storageKey={`sitguru-intern-draft:campus-lead:${card.internId}`} action={saveCampusLead} className={`${DESK_UI.card} grid content-start gap-2 p-4`} showSaveButton={false}>
          <h2 className="font-black text-[#0F2744]">Add lead</h2>
          <input type="hidden" name="returnTo" value={eventMode ? "/intern/campus-growth/event" : "/intern/campus-growth"} />
          <input type="hidden" name="internId" value={card.internId} />
          <input name="name" required placeholder="Name" className="min-h-11 rounded-xl border px-3 text-sm" />
          <select name="type" className="min-h-11 rounded-xl border px-3 text-sm">{CAMPUS_LEAD_TYPES.map((type) => <option key={type}>{type}</option>)}</select>
          <input name="organization" placeholder="Organization" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="contact" placeholder="Contact" className="min-h-11 rounded-xl border px-3 text-sm" />
          <textarea name="notes" rows={2} placeholder="What did you talk about?" className="rounded-xl border px-3 py-2 text-sm" />
          <button className="rounded-full bg-[#0D5C3A] px-4 py-2 text-sm font-bold !text-white">Save lead</button>
        </InternAutosaveForm>
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <div id="campus-tracking-form">
        <InternAutosaveForm storageKey={`sitguru-intern-draft:campus-link:${card.internId}`} action={saveCampusLink} className={`${DESK_UI.card} grid gap-2 p-4`} saveLabel="Save tracking draft">
          <h2 className="font-black text-[#0F2744]">Tracking link</h2>
          <p className="text-xs font-semibold text-slate-500">Business attribution only. This does not enroll you as an Ambassador or pay PetPerks rewards.</p>
          <input type="hidden" name="returnTo" value="/intern/campus-growth" />
          <input type="hidden" name="internId" value={card.internId} />
          <input type="hidden" name="campus" value={card.campusName} />
          <input name="campaign" placeholder="Campaign name" className="min-h-11 rounded-xl border px-3 text-sm" />
          <select name="target" className="min-h-11 rounded-xl border px-3 text-sm">{CAMPUS_TARGETS.map((target) => <option key={target} value={target}>{target.replaceAll("_", " ")}</option>)}</select>
          <select name="channel" className="min-h-11 rounded-xl border px-3 text-sm">{CAMPUS_CHANNELS.map((channel) => <option key={channel}>{channel}</option>)}</select>
          <button className="rounded-full bg-[#2563EB] px-4 py-2 text-sm font-bold !text-white">Create tracking link</button>
          <ul className="space-y-2 text-sm font-semibold">
            {links.map((link) => (
              <li key={link.id}><CampusLinkShareCard link={link} visitsAvailable={sourceHealth.visits}/></li>
            ))}
          </ul>
        </InternAutosaveForm>
        </div>
        <div id="campus-results-form">
        <InternAutosaveForm storageKey={`sitguru-intern-draft:campus-results:${card.internId}`} action={saveCampusResult} className={`${DESK_UI.card} grid gap-2 p-4`} showSaveButton={false}>
          <h2 className="font-black text-[#0F2744]">Record results</h2>
          <input type="hidden" name="returnTo" value="/intern/campus-growth" />
          <input type="hidden" name="internId" value={card.internId} />
          <p className="text-xs font-semibold text-amber-900">Manually entered outcomes are unverified reports. Include your source and reporting period below.</p>
          <input name="petParents" inputMode="numeric" placeholder="Pet Parent registrations" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="guruApplications" inputMode="numeric" placeholder="Future Guru applications" className="min-h-11 rounded-xl border px-3 text-sm" />
          <input name="bookings" inputMode="numeric" placeholder="Bookings, if known" className="min-h-11 rounded-xl border px-3 text-sm" />
          <textarea name="lesson" rows={2} placeholder="What did you learn?" className="rounded-xl border px-3 py-2 text-sm" />
          <textarea name="recommendation" rows={2} placeholder="What should SitGuru repeat, change, or stop?" className="rounded-xl border px-3 py-2 text-sm" />
          <button className="rounded-full bg-[#2563EB] px-4 py-2 text-sm font-bold !text-white">Save results</button>
        </InternAutosaveForm>
        </div>
      </section>

      <section id="review-queue" className={`${DESK_UI.card} p-4`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-black text-[#0F2744]">Opportunities and rules</h2>
          <Link href="/intern/campus-growth/event" className="text-sm font-bold text-[#2563EB]">Event mode</Link>
        </div>
        {card.policyNotes ? <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950">Campus rules: {card.policyNotes}</p> : <p className="mt-2 text-sm font-semibold text-slate-500">University rules are not confirmed yet. Do not treat another campus as permission for this one.</p>}
        <ul className="mt-3 space-y-2">
          {opportunities.map((row) => {
            const view = campusApprovalView(row.approval);
            return (
              <li key={row.id} className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm">
                <p className="font-black text-[#0F2744]">{row.title}</p>
                <p className="font-semibold text-slate-600">{row.type} · {row.status}</p>
                <span className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-bold ${view.tone}`}>{view.label}</span>
                {campusExecutionAllowed(row.approval) ? <p className="mt-1 font-semibold text-[#166534]">SitGuru approved this idea. Confirm any separate campus permission and supervisor instructions before publishing.</p> : <p className="mt-1 font-semibold text-slate-500">Wait for review before you execute this.</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <section id="campus-missions" className={`${DESK_UI.card} p-4`}>
        <h2 className="font-black text-[#0F2744]">Campus missions</h2>
        {missions.length ? missions.map((row) => (
          <p key={row.id} className="mt-2 text-sm font-semibold text-slate-700"><Link href="/intern/assignments" className="font-black text-[#2563EB]">{row.title}</Link> · due {row.dueOn || "not set"}</p>
        )) : <p className="mt-2 text-sm font-semibold text-slate-500">Published missions from your manager show up with your assignments. Drafts stay private.</p>}
        <div className="mt-3 flex flex-wrap gap-3 text-sm font-bold text-[#2563EB]">
          <Link href="/intern/assignments">Open my mission</Link>
          <Link href="/intern/messages">Ask Ava</Link>
          <Link href="/intern/help/campus-growth">How Campus Growth works</Link>
        </div>
        {leads.length ? <p className="mt-3 text-sm font-semibold text-slate-600">{leads.length} lead{leads.length === 1 ? "" : "s"} saved. Your manager coordinates follow-up.</p> : null}
      </section>
    </div>
  );
}
