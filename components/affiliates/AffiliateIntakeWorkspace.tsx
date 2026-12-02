import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAffiliatePublisherControls, intakeStatuses, readAgreementAcceptance, researchFields } from "@/lib/affiliates/program";
import { getAffiliateStaff } from "@/lib/affiliates/staff";
import { submitAffiliateStaffForm } from "@/lib/affiliates/staff-actions";
import { PublisherBookingPreflight } from "./PublisherBookingPreflight";
import { PublisherFinanceDesk } from "./PublisherFinanceDesk";

const inputClass = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-950";
const buttonClass = "inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-4 py-2 font-bold !text-white";
const panelClass = "min-w-0 space-y-4 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6";
const intakeColumns = "id,affiliate_id,organization_name,contact_name,business_email,website,organization_type,social_channels,geographic_audience,monthly_traffic,promotional_methods,existing_affiliations,joining_reason,acknowledgment_version,acknowledged_at,assigned_to,research,status,revision,created_at";
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

const results = {
  saved: "Saved.",
  duplicate: "A prospect with that name already exists.",
  conflict: "Another staff member updated this record. Review the latest information before trying again.",
  invalid: "Check the required fields and try again.",
  verified_account_required: "Ask the applicant to verify a SitGuru account with their application email before publishing an agreement.",
  agreement_required: "The verified affiliate owner must accept the latest agreement before activation.",
  existing_account: "An existing affiliate account must be reconciled before publishing this agreement.",
  invalid_visibility: "Public enrollment requires both public and staff visibility.",
  write_failed: "The update could not be saved. Try again later.",
} as const;

type Query = { status?: string; case?: string; search?: string; result?: string; booking?: string; finance?: string };
type Props = { portal: "manager" | "admin"; searchParams: Promise<Query> };

export default async function AffiliateIntakeWorkspace({ portal, searchParams }: Props) {
  const actor = await getAffiliateStaff(portal);
  if (!actor) notFound();

  const [controls, params] = await Promise.all([getAffiliatePublisherControls(), searchParams]);
  if (!controls.internal_visibility && portal !== "admin") notFound();
  const path = portal === "admin" ? "/admin/affiliates" : "/manager/affiliates";
  const status = typeof params.status === "string" && Object.hasOwn(intakeStatuses, params.status) ? params.status : "";
  const search = typeof params.search === "string" ? params.search.trim().slice(0, 100) : "";
  const caseId = z.string().uuid().safeParse(params.case);
  const result = typeof params.result === "string" && Object.hasOwn(results, params.result) ? results[params.result as keyof typeof results] : "";

  const programControls = portal === "admin" ? (
    <section className={panelClass}>
      <h2 className="text-xl font-bold">Program controls</h2>
      {controls.revision === 0 ? <p role="alert">Program settings are temporarily unavailable.</p> : (
        <>
          <dl className="grid gap-2 sm:grid-cols-2">
            {Object.entries({
              "Staff visibility": controls.internal_visibility,
              "Public visibility": controls.public_visibility,
              "Public enrollment": controls.public_enrollment,
              "Referral tracking": controls.referral_tracking,
              "Commission accrual": controls.commission_accrual,
              "Payout processing": controls.payout_processing,
              "Automatic payouts": controls.automatic_payouts,
            }).map(([label, enabled]) => <div className="flex justify-between gap-3 border-b py-2" key={label}><dt>{label}</dt><dd className="font-semibold">{enabled ? "Enabled" : "Disabled"}</dd></div>)}
          </dl>
          {actor.isSuperUser && (
            <form action={submitAffiliateStaffForm} className="space-y-2 border-t pt-3">
              <input name="portal" type="hidden" value={portal} />
              <input name="intent" type="hidden" value="update_visibility" />
              <input name="revision" type="hidden" value={controls.revision} />
              {[
                ["internal_enabled", "Enable staff visibility", controls.internal_visibility],
                ["public_enabled", "Show the public program pages", controls.public_visibility],
                ["enrollment_enabled", "Accept public applications", controls.public_enrollment],
              ].map(([name, label, value]) => (
                <label className="flex min-h-11 items-center gap-3 font-semibold" key={String(name)}>
                  <input className="size-5 accent-emerald-800" type="checkbox" name={String(name)} value="yes" defaultChecked={Boolean(value)} />{String(label)}
                </label>
              ))}
              <button className={buttonClass}>Save visibility settings</button>
            </form>
          )}
        </>
      )}
      <Link href="/admin/partners/affiliates" className="inline-flex min-h-11 items-center font-semibold text-emerald-800 underline">Existing affiliate records</Link>
    </section>
  ) : null;

  const workspaceHeading = (
    <section aria-labelledby="affiliate-workspace-heading" data-brand-green className="rounded-3xl bg-[#083b2e] p-6 text-white sm:p-9">
      <h1 id="affiliate-workspace-heading" className="text-3xl font-black !text-white sm:text-4xl">Affiliate &amp; Publisher Program</h1>
      <p className="mt-2 text-emerald-50">Research prospects and review applications.</p>
    </section>
  );

  if (!controls.internal_visibility) {
    return <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 text-slate-950">
      {workspaceHeading}
      {result && <p role="status">{result}</p>}
      {programControls}
    </div>;
  }

  let pipeline = supabaseAdmin.from("affiliate_publisher_intake")
    .select("id,organization_name,status,created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(50);
  if (status) pipeline = pipeline.eq("status", status);
  if (search) pipeline = pipeline.ilike("organization_name", "%" + search.replace(/[\\%_]/g, "\\$&") + "%");

  const [queue, detail, audit, prospects, reviews] = await Promise.all([
    pipeline,
    caseId.success ? supabaseAdmin.from("affiliate_publisher_intake").select(intakeColumns).eq("id", caseId.data).maybeSingle() : null,
    caseId.success ? supabaseAdmin.from("affiliate_publisher_audit").select("id,event,details,created_at").eq("intake_id", caseId.data).order("id", { ascending: false }).limit(30) : null,
    supabaseAdmin.from("affiliate_publisher_intake").select("id", { count: "exact", head: true }).eq("status", "prospect"),
    supabaseAdmin.from("affiliate_publisher_intake").select("id", { count: "exact", head: true }).in("status", ["received", "review", "information_requested"]),
  ]);

  if (queue.error || detail?.error || audit?.error || prospects.error || reviews.error) {
    console.error("[affiliate workspace] pipeline unavailable");
    return <div role="alert" className={panelClass}>The affiliate pipeline is temporarily unavailable.</div>;
  }
  const selected = detail?.data;
  const agreement = portal === "admin" && selected?.affiliate_id
    ? await supabaseAdmin.from("affiliate_publisher_agreement_versions")
      .select("id,title,version,published_at,affiliate_publisher_agreement_acceptances(accepted_at)")
      .eq("affiliate_id", selected.affiliate_id).order("version", { ascending: false }).limit(1).maybeSingle()
    : null;
  const acceptedAt = readAgreementAcceptance(agreement?.data?.affiliate_publisher_agreement_acceptances);
  const currentStatus = selected?.status as keyof typeof intakeStatuses | undefined;
  const reviewStates = currentStatus === "prospect" ? ["prospect", "review"]
    : currentStatus === "received" ? ["received", "review", "information_requested"]
    : ["review", "information_requested"];

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 text-slate-950 sm:px-6">
      {workspaceHeading}
      {result && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-950">{result}</p>}
      <div className="grid grid-cols-2 gap-3">
        <div className={panelClass}><p>Prospective affiliates</p><p className="text-3xl font-black">{prospects.count}</p></div>
        <div className={panelClass}><p>Awaiting review</p><p className="text-3xl font-black">{reviews.count}</p></div>
      </div>
      {programControls}
      {portal === "admin" && <>
        <PublisherBookingPreflight booking={params.booking} accrualEnabled={controls.commission_accrual} />
        <PublisherFinanceDesk outcome={params.finance} isSuperUser={actor.isSuperUser} />
      </>}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={panelClass}>
          <h2 className="text-xl font-bold">Affiliate pipeline</h2>
          <form className="flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 font-semibold">Organization<input className={inputClass} name="search" defaultValue={search} maxLength={100} /></label>
            <label className="font-semibold">Status<select className={inputClass} name="status" defaultValue={status}>
              <option value="">All statuses</option>
              {Object.entries(intakeStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <button className={buttonClass}>Filter</button>
          </form>
          {queue.count !== null && queue.count > 50 && <p className="text-sm">Showing the 50 newest of {queue.count} records.</p>}
          {queue.data?.length ? (
            <ul className="divide-y divide-slate-200">
              {queue.data.map((entry) => {
                const query = new URLSearchParams({ case: entry.id });
                if (status) query.set("status", status);
                if (search) query.set("search", search);
                return <li key={entry.id}><Link href={path + "?" + query.toString() + "#affiliate-record"} className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-2 text-emerald-900 hover:underline"><span className="min-w-0 break-words font-bold">{entry.organization_name}</span><span>{intakeStatuses[entry.status as keyof typeof intakeStatuses]}</span></Link></li>;
              })}
            </ul>
          ) : <p>No matching affiliates.</p>}
        </section>
        <section className={panelClass}>
          <h2 className="text-xl font-bold">Add a prospect</h2>
          <form action={submitAffiliateStaffForm} className="space-y-3">
            <input name="portal" value={portal} type="hidden" />
            <input name="intent" value="prospect" type="hidden" />
            <label className="block font-semibold">Organization<input name="organization" className={inputClass} maxLength={140} required /></label>
            <label className="block font-semibold">Internal note<textarea name="note" className={inputClass} maxLength={3000} rows={3} required /></label>
            <button className={buttonClass}>Add prospect</button>
          </form>
        </section>
      </div>
      {selected && <section id="affiliate-record" className={panelClass}>
        <h2 className="break-words text-2xl font-black">{selected.organization_name}</h2>
        <p className="font-semibold">{currentStatus && intakeStatuses[currentStatus]}</p>
        <dl className="grid gap-3 sm:grid-cols-2">
          {Object.entries({
            "Contact": selected.contact_name, "Business email": selected.business_email, "Website": selected.website,
            "Organization type": selected.organization_type, "Social channels": selected.social_channels,
            "Audience": selected.geographic_audience, "Estimated monthly traffic": selected.monthly_traffic,
            "Promotional methods": selected.promotional_methods, "Existing affiliations": selected.existing_affiliations,
            "Reason for joining": selected.joining_reason, "Prospective article": selected.research.article,
            "Pilot proposal": selected.research.pilot_proposal, "Application acknowledgment": selected.acknowledgment_version,
            "Acknowledged": selected.acknowledged_at ? date.format(new Date(selected.acknowledged_at)) + " UTC" : null,
          }).filter(([, value]) => value !== null && value !== undefined && value !== "").map(([label, value]) => (
            <div className="min-w-0 break-words" key={label}><dt className="font-semibold">{label}</dt><dd className="whitespace-pre-wrap">{String(value)}</dd></div>
          ))}
        </dl>
        {currentStatus && reviewStates.includes(currentStatus) && (
          <form action={submitAffiliateStaffForm} className="space-y-4 border-t pt-4">
            <h3 className="text-lg font-bold">Research and review</h3>
            <input name="portal" type="hidden" value={portal} />
            <input name="intent" type="hidden" value="review" />
            <input name="intake" type="hidden" value={selected.id} />
            <input name="revision" type="hidden" value={selected.revision} />
            <div className="grid gap-3 sm:grid-cols-2">
              {researchFields.map(([key, label]) => <label className="block font-semibold" key={key}>{label}<textarea className={inputClass} maxLength={2000} rows={2} name={"research_" + key} defaultValue={selected.research[key] ?? ""} /></label>)}
            </div>
            <label className="block max-w-sm font-semibold">Review status<select className={inputClass} name="status" defaultValue={currentStatus}>
              {reviewStates.map((value) => <option key={value} value={value}>{intakeStatuses[value as keyof typeof intakeStatuses]}</option>)}
            </select></label>
            <label className="block font-semibold">Internal review note<textarea className={inputClass} name="note" required rows={3} maxLength={3000} /></label>
            <button className={buttonClass}>Save review</button>
          </form>
        )}
        {portal === "admin" && selected.acknowledged_at && (currentStatus === "review" || currentStatus === "information_requested") && (
          <form action={submitAffiliateStaffForm} className="space-y-4 border-t pt-4">
            <h3 className="text-lg font-bold">Application decision</h3>
            <input name="portal" type="hidden" value={portal} />
            <input name="intent" type="hidden" value="decision" />
            <input name="intake" type="hidden" value={selected.id} />
            <input name="revision" type="hidden" value={selected.revision} />
            <label className="block font-semibold">Decision note<textarea className={inputClass} name="note" required rows={3} maxLength={3000} /></label>
            <div className="flex flex-wrap gap-3">
              <button className={buttonClass} name="decision" value="approved">Approve for onboarding</button>
              <button className="min-h-11 rounded-xl border border-red-200 px-4 py-2 font-bold text-red-800" name="decision" value="rejected">Reject application</button>
            </div>
          </form>
        )}
        {portal === "admin" && (currentStatus === "active" || (acceptedAt && (currentStatus === "onboarding" || currentStatus === "paused"))) && (
          <form action={submitAffiliateStaffForm} className="space-y-3 border-t pt-4">
            <h3 className="text-lg font-bold">Affiliate account</h3>
            <input name="portal" type="hidden" value="admin" />
            <input name="intent" type="hidden" value="account_status" />
            <input name="intake" type="hidden" value={selected.id} />
            <input name="revision" type="hidden" value={selected.revision} />
            <input name="next_status" type="hidden" value={currentStatus === "active" ? "paused" : "active"} />
            <button className={buttonClass}>{currentStatus === "active" ? "Pause account" : "Activate account"}</button>
          </form>
        )}
        {portal === "admin" && (currentStatus === "approved" || currentStatus === "onboarding") && (
          <form action={submitAffiliateStaffForm} className="space-y-4 border-t pt-4">
            <h3 className="text-lg font-bold">Publish an agreement</h3>
            {agreement?.error && <p role="alert">Agreement history is temporarily unavailable.</p>}
            {agreement?.data && (
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="break-words font-semibold">{agreement.data.title}, version {agreement.data.version}</p>
                <p>{acceptedAt ? "Accepted " + date.format(new Date(acceptedAt)) + " UTC" : "Awaiting acceptance"}</p>
              </div>
            )}
            <p>Use the approved terms. Publishing starts onboarding for the verified SitGuru account associated with the application email.</p>
            <input name="portal" type="hidden" value={portal} />
            <input name="intent" type="hidden" value="publish_agreement" />
            <input name="intake" type="hidden" value={selected.id} />
            <input name="revision" type="hidden" value={selected.revision} />
            <label className="block font-semibold">Agreement title<input name="title" className={inputClass} maxLength={160} required /></label>
            <label className="block font-semibold">Full approved terms<textarea name="terms" className={inputClass} required rows={7} maxLength={20000} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block font-semibold">Commission rate in basis points<input name="rate_basis_points" className={inputClass} type="number" min={0} max={10000} step={1} required /></label>
              <label className="block font-semibold">Attribution window in days<input name="attribution_days" className={inputClass} type="number" min={1} max={365} step={1} required /></label>
              <label className="block font-semibold">Settlement hold in days<input name="hold_days" className={inputClass} type="number" min={1} max={365} step={1} required /></label>
              <label className="block font-semibold">Minimum payout in cents<input name="minimum_payout_cents" className={inputClass} type="number" min={0} max={1000000} step={1} required /></label>
            </div>
            <button className={buttonClass}>Publish this version</button>
          </form>
        )}
        <h3 className="border-t pt-4 text-lg font-bold">Review history</h3>
        {audit?.data?.length ? <ul className="space-y-3">{audit.data.map((event) => <li className="break-words" key={event.id}><time dateTime={event.created_at}>{date.format(new Date(event.created_at))} UTC</time><p>{event.details.note || event.event.replaceAll("_", " ")}</p></li>)}</ul> : <p>No activity recorded.</p>}
      </section>}
    </div>
  );
}
