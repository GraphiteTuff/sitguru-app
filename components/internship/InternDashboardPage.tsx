import { loadInbox } from "@/lib/announcements/server";
import { withInternView } from "@/lib/internship/intern-view-links";
import { internPortalFirstName } from "@/lib/internship/portal";
import { redirect, notFound } from "next/navigation";
import { canonicalInternDashboardPath, findNamedInternDashboardId } from "@/lib/internship/named-dashboard-server";
import { withNamedDashboardQuery } from "@/lib/internship/named-dashboard";
import InternPortalShell from "@/components/internship/InternPortalShell";
import ProgramStatusBanner from "@/components/internship/ProgramStatusBanner";
import GrowthWorkstreamSwitcher from "@/components/portal/GrowthWorkstreamSwitcher";
import { getProgramStatus } from "@/lib/internship/program-controls";
import { countDeskUnread } from "@/lib/messaging/mark-conversation-read";
import { createClient } from "@/lib/supabase/server";
import { getAdminIdentity } from "@/lib/admin/access";
import { isGrowthOnlyRole } from "@/lib/admin/growth-paths";
import { canPreviewInternPortal, internshipActorKind } from "@/lib/internship/manager-access";
import { isFounderPersonalMarketplaceEmail } from "@/lib/admin/super-users";
import InternStudentDashboard from "@/components/internship/InternStudentDashboard";
import InternshipGrowthWorkspace from "@/components/internship/InternshipGrowthWorkspace";
import InternAvatar from "@/components/internship/InternAvatar";
import { INTERNSHIP_ADMIN_PATH } from "@/lib/internship/constants";
import {
  documentationInternWorkspace,
  documentationPromoteEvents,
} from "@/lib/internship/documentation-fixture";
import {
  internDocumentationModeEnabled,
  internDocumentationScene,
} from "@/lib/internship/documentation-mode";
import { internOnboardingComplete, INTERNSHIP_ONBOARDING_PATH } from "@/lib/internship/onboarding";
import {
  findInternByAccount,
  findInternById,
  getInternOnboarding,
  getInternWorkspace,
  linkInternUserId,
} from "@/lib/internship/queries";
import { lookupProfileAvatarForUser } from "@/lib/internship/avatar";
import { listInternPromoteEvents } from "@/lib/internship/intern-promote-events";
import Link from "next/link";
import { internLegacySectionRedirect, withInternFlash } from "@/lib/internship/intern-routes";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || "";
}

export default async function InternDashboardPage({
  searchParams, named,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
  named?: { school: string; student: string };
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const params = searchParams ? await searchParams : {};
  let viewId = named ? "" : first(params.view);
  const ok = first(params.ok);
  const error = first(params.error);

  // Flat IA: legacy tab/tool queries redirect to one-click sidebar pages.
  if (!named && !viewId) {
    const flat = internLegacySectionRedirect({
      tab: first(params.tab),
      focus: first(params.focus),
      tool: first(params.tool),
      work: first(params.work),
      edit: first(params.edit),
    });
    if (flat && flat !== "/intern") {
      redirect(withInternFlash(flat, { ok, error }));
    }
  }

  if (internDocumentationModeEnabled()) {
    const workspace = documentationInternWorkspace(
      internDocumentationScene(first(params.doc)),
    );
    const panel = first(params.panel);
    return (
      <div className="w-full min-w-0 space-y-4">
        {panel === "workspace" ? (
          <InternshipGrowthWorkspace
            data={workspace}
            mode="intern"
            preview={false}
            initialTab={first(params.workspaceTab) || "campaigns"}
          />
        ) : (
          <InternStudentDashboard
            data={workspace}
            events={documentationPromoteEvents()}
            preview={false}
            initialTab={first(params.tab)}
            initialTool={first(params.tool) || null}
            initialWorkFilter={first(params.work)}
            initialDate={first(params.date)}
            initialProfileOpen={first(params.edit) === "page"}
          />
        )}
      </div>
    );
  }

  if (!user) redirect("/intern/login");

  const admin = await getAdminIdentity();
  const ownIntern = await findInternByAccount({
    userId: user.id,
    email: user.email,
  });
  const kind = internshipActorKind({
    role: admin?.role,
    isSuperUser: admin?.isSuperUser,
    isIntern: Boolean(ownIntern),
  });
  const portalAccess = {
    actor: kind,
    canAccessAdmin: admin?.canAccessAdmin,
    growthOnly: Boolean(admin && isGrowthOnlyRole(admin.role) && !admin.isSuperUser),
    actorUserId: user.id,
    actorInternId: ownIntern?.id,
  };
  if (named) {
    if (!ownIntern && !admin?.canAccessAdmin && kind !== "manager" && kind !== "supervisor") notFound();
    viewId = await findNamedInternDashboardId(named.school, named.student) || "";
    if (!viewId) notFound();
  }

  let intern = ownIntern;
  let preview = false;
  if (viewId) {
    const target = await findInternById(viewId);
    if (
      target &&
      target.id !== ownIntern?.id &&
      canPreviewInternPortal({
        ...portalAccess,
        targetInternId: target.id,
        managerUserId: target.managerUserId,
      })
    ) {
      intern = target;
      preview = true;
    }
  }

  if (named && intern?.id !== viewId) notFound();

  if (!intern) {
    if (admin?.canAccessAdmin) redirect(`${INTERNSHIP_ADMIN_PATH}/portal`);
    if (isFounderPersonalMarketplaceEmail(user.email)) {
      const avatarUrl = await lookupProfileAvatarForUser({
        userId: user.id,
        email: user.email,
        metadata: {
          ...(user.app_metadata || {}),
          ...(user.user_metadata || {}),
        },
      });
      const firstName =
        String(user.user_metadata?.full_name || user.user_metadata?.name || "")
          .trim()
          .split(/\s+/)[0] || "there";
      return (
        <main className="mx-auto max-w-lg px-4 py-10">
          <section
            className="public-dark-section rounded-[1.75rem] p-5 sm:p-6"
            data-brand-green
            style={{ background: "#166534" }}
          >
            <div className="flex items-center gap-4">
              <InternAvatar
                name={firstName}
                email={user.email}
                src={avatarUrl}
                size="lg"
              />
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] !text-white/80">
                  Intern portal
                </p>
                <h1 className="mt-1 text-2xl font-black !text-white">Hey, {firstName}</h1>
              </div>
            </div>
            <p className="mt-4 text-sm font-semibold !text-white/90">
              Your intern workspace opens after SitGuru approves your access request.
            </p>
          </section>
          <section className="rounded-[1.75rem] border border-emerald-100 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-2">
              <Link
                href="/customer/dashboard"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#166534] px-4 text-sm font-black !text-white"
              >
                Pet Parent dashboard
              </Link>
              <Link
                href="/intern/request"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-black text-emerald-900"
              >
                Request internship access
              </Link>
            </div>
          </section>
        </main>
      );
    }
    redirect("/intern/request");
  }

  if (!preview && !intern.userId) {
    await linkInternUserId(intern.id, user.id);
  }

  if (!preview) {
    const ack = await getInternOnboarding(intern.id);
    if (!internOnboardingComplete(ack)) redirect(INTERNSHIP_ONBOARDING_PATH);
  }

  const canonical = await canonicalInternDashboardPath(intern);
  if (!named && canonical) redirect(withNamedDashboardQuery(canonical, params));
  if (named && !canonical) notFound();
  if (named && (canonical !== `/intern/${named.school}/${encodeURIComponent(named.student)}` || params.view !== undefined)) redirect(withNamedDashboardQuery(canonical!, params));

  const workspace = await getInternWorkspace(intern.id);
  if (!workspace) redirect("/intern/login");

  const [promoteEvents, announcementInbox] = await Promise.all([listInternPromoteEvents(),loadInbox("intern",intern.id)]);
  const unreadAnnouncements=announcementInbox.items.filter(i=>!i.read_at).length;

  const dashboard = (
    <div className="w-full min-w-0 space-y-4">
      {preview ? (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-amber-200 bg-amber-50 px-4 py-3">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-amber-950">
              <InternAvatar name={internPortalFirstName(workspace.intern)} email={workspace.intern.email} src={workspace.intern.avatarUrl} size="sm" />
              Student preview: {internPortalFirstName(workspace.intern)}. Your signed-in account is unchanged.
            </p>
            <Link
              href={`${INTERNSHIP_ADMIN_PATH}/interns/${intern.id}`}
              className="inline-flex min-h-11 items-center rounded-2xl bg-[#166534] px-4 text-xs font-black !text-white"
            >
              Employer review
            </Link>
          </div>
        </section>
      ) : null}
      <section className="rounded-2xl border border-sky-200 bg-sky-50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-black text-sky-950">Announcements {unreadAnnouncements ? `· ${unreadAnnouncements} unread` : ""}</h2><Link href={withInternView("/intern/announcements",preview?intern.id:null)} className="font-bold text-sky-900 underline">View all</Link></div>{announcementInbox.items.slice(0,3).map(i=><p key={i.announcement.id} className="mt-2 text-sm text-slate-800">{i.announcement.title}{i.announcement.requires_ack&&!i.acknowledged_at?" · Action required":""}</p>)}{!announcementInbox.items.length&&<p className="mt-2 text-sm text-slate-600">{announcementInbox.error?"Announcements temporarily unavailable.":"No recent announcements."}</p>}</section>
      <InternStudentDashboard
        data={workspace}
        events={promoteEvents}
        preview={preview}
        viewId={preview ? intern.id : ""}
        notice={
          ok
            ? { kind: "ok", message: ok }
            : error
              ? { kind: "error", message: error }
              : null
        }
        initialTab={first(params.tab)}
        initialTool={first(params.tool) || null}
        initialWorkFilter={first(params.work)}
        initialDate={first(params.date)}
        initialProfileOpen={first(params.edit) === "page"}
      />
    </div>
  );
  if (!named) return dashboard;
  const [status, unreadMessages] = await Promise.all([
    preview ? null : getProgramStatus(intern.cohortId),
    countDeskUnread(user.id),
  ]);
  return (
    <InternPortalShell assigned onboarded namedHomePath={canonical!} namedPreviewId={preview ? intern.id : ""}
      profileTitle={preview ? "Intern Portal" : intern.internshipTitle || "Intern Portal"}
      schoolLogoUrl={workspace.university?.logoUrl || ""} unreadMessages={unreadMessages} unreadAnnouncements={unreadAnnouncements}
      beforeChildren={<>{!preview ? <ProgramStatusBanner status={status} /> : null}<GrowthWorkstreamSwitcher role="intern" /></>}>
      {dashboard}
    </InternPortalShell>
  );
}
