import CreatorAffiliateAdmin from "@/components/creators/CreatorAffiliateAdmin";
import CreatorPaymentHistory from "@/components/creators/CreatorPaymentHistory";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/admin/access";
import { listContractorPeriods } from "@/lib/staff-time/queries";
import AdminPaymentQueue from "@/components/staff-time/AdminPaymentQueue";
import TeamHoursTracking from "@/components/staff-time/TeamHoursTracking";
import { loadPaidTeamTracking } from "@/lib/staff-time/team-tracking";
import { loadTeamPaymentAvatars } from "@/lib/staff-time/team-avatars";
import { GrowthPageFrame, GrowthPrimaryLink } from "@/components/admin/growth/GrowthPageFrame";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || "";
}

/**
 * The one authoritative admin ledger for contractor time, review and payments.
 * Finance routes redirect here. Manager submits to the same staff_payment_periods
 * rows that this page loads, regardless of a period's start or end date.
 */
export default async function AdminPeoplePaymentsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getAdminIdentity();
  if (!actor?.canAccessAdmin) {
    redirect("/admin/login?next=/admin/hr/people/payments");
  }
  const canAccessContractorFinance =
    actor.isSuperUser || actor.canAccessFinancials ||
    ["hr_admin", "operations_admin"].includes(actor.role);
  if (!canAccessContractorFinance) redirect("/admin");

  const params = searchParams ? await searchParams : {};
  const person = first(params.person);
  const [allItems,team] = await Promise.all([listContractorPeriods(person || undefined),loadPaidTeamTracking()]);

  const avatars = await loadTeamPaymentAvatars([...team.map(p=>p.engagement.userId), ...allItems.map(p=>p.engagement.userId)]);

  const count = (status: string) =>
    allItems.filter((item) => item.period.status === status).length;

  const submitted = allItems.filter(item=>item.period.status==="manager_approved"||(item.period.status==="submitted"&&!item.isIntern)).length;
  const ready = allItems.filter((item) =>
    ["approved", "ready_for_payment", "processing"].includes(item.period.status),
  ).length;
  const corrections = count("needs_correction");
  const paid = count("paid");

  return (
    <div className="admin-desk-surface">
      <GrowthPageFrame
        variant="desk"
        kicker="Admin HQ · HR & Financials"
        title="Team Hours & Payments"
        detail="One central finance workspace for managers and all interns. Review recorded hours, approve submitted pay periods, track payments due, and reconcile confirmed bank transfers."
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/hr/people"
              className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-black text-[#0F2744]"
            >
              Team Members
            </Link>
            {person ? <Link href="/admin/hr/people/payments" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-4 text-sm font-black">All team members</Link> : null}
            <GrowthPrimaryLink href="/admin/hr/people/payments/export">
              Export Paid
            </GrowthPrimaryLink>
          </div>
        }
      >
        {!person && <><CreatorPaymentHistory admin/><CreatorAffiliateAdmin/></>}
        <TeamHoursTracking team={team} items={allItems} person={person} avatars={avatars} />
        <section aria-label="Payment status summary" className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Ready for Admin review", value: submitted, href: "#approvals", tone: "bg-amber-50 border-amber-200 text-amber-950" },
            { label: "Ready for payment", value: ready, href: "#payment-queue", tone: "bg-blue-50 border-blue-200 text-blue-950" },
            { label: "Needs correction", value: corrections, href: "#corrections", tone: "bg-orange-50 border-orange-200 text-orange-950" },
            { label: "Paid periods", value: paid, href: "#paid-history", tone: "bg-emerald-50 border-emerald-200 text-emerald-950" },
          ].map((card) => (
            <Link href={card.href} key={card.label} className={`block rounded-2xl border p-4 transition-colors hover:brightness-[.98] ${card.tone}`}>
              <p className="text-xs font-black uppercase tracking-wide">{card.label}</p>
              <p className="mt-2 text-3xl font-black tabular-nums">{card.value}</p>
              <p className="mt-1 text-xs font-semibold">View below</p>
            </Link>
          ))}
        </section>

        {allItems.length === 0 ? (
          <section role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
            <h2 className="text-lg font-black">No submitted or reviewed payment periods for this selection</h2>
            <p className="mt-2 font-medium">
              Draft hours are displayed in Team Hours &amp; Draft Timesheets above. Submitted periods will appear in the approval queue below when the worker confirms them.
            </p>
          </section>
        ) : null}

        <AdminPaymentQueue
          mode="all"
          items={allItems}
          avatars={avatars}
          canAct={actor.isSuperUser || [
            "founder", "owner", "super_admin", "hr_admin", "operations_admin", "billing_admin", "finance_admin",
          ].includes(actor.role)}
          notice={
            first(params.ok)
              ? { kind: "ok", message: first(params.ok) }
              : first(params.error)
                ? { kind: "error", message: first(params.error) }
                : null
          }
        />
      </GrowthPageFrame>
    </div>
  );
}
