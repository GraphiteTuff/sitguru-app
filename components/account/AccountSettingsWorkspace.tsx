import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Bell, CircleHelp, LockKeyhole, ShieldCheck, Smartphone, UserRound, UsersRound, Volume2, Settings2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthorizedDashboardTargets, resolveAuthorizedRolesFromProfile } from "@/lib/dashboard/role-switch";
import type { DashboardSwitchRole } from "@/lib/dashboard/role-switch";
import AccountDeliveryPreferences from "./AccountDeliveryPreferences";
import AccountLifecycleRequests from "./AccountLifecycleRequests";
import MessengerSoundSettings from "./MessengerSoundSettings";
import TextPreferences from "@/components/messaging/TextPreferences";

const profileRoutes: Record<DashboardSwitchRole, string> = {
  parent: "/customer/dashboard/profile",
  guru: "/guru/dashboard/settings",
  ambassador: "/ambassador/dashboard",
  intern: "/intern/settings",
  manager: "/intern/manage",
  growth: "/manager/settings",
  admin: "/admin/profile",
};
const quickLink = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold !text-[#0D5C3A] transition hover:border-emerald-300 hover:bg-emerald-50";
const panel = "scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7";

export default async function AccountSettingsWorkspace({ advanced = false }: { advanced?: boolean }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/account/${advanced ? "advanced" : "settings"}`);
  const [{ data: profile }, { data: roleRows }, { data: guru }, { data: partner }, { data: creator }] = await Promise.all([
    supabase.from("profiles").select("full_name,role,account_type").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("gurus").select("id").eq("user_id", user.id).limit(1).maybeSingle(),
    supabaseAdmin.from("partners").select("id").eq("owner_user_id", user.id).eq("status", "active").limit(1).maybeSingle(),
    supabaseAdmin.from("creator_network_profiles").select("slug").eq("owner_user_id", user.id).limit(1).maybeSingle(),
  ]);
  const roles = resolveAuthorizedRolesFromProfile({
    profile, roleRows: roleRows?.map(row => row.role), email: user.email_confirmed_at ? user.email : undefined, hasGuruRecord: Boolean(guru),
  });
  const targets = [
    ...getAuthorizedDashboardTargets({ authorizedRoles: roles }).map(target => ({ id: target.id as string, label: target.shortLabel, href: profileRoutes[target.id] })),
    ...(partner ? [{ id: "partner", label: "Partner", href: "/partners/dashboard" }] : []),
    ...(creator ? [{ id: "creator", label: "Creator", href: "/reads/creators/studio" }] : []),
  ];
  const name = profile?.full_name || "SitGuru member";
  const hasGuru = roles.includes("guru");
  const nav = [
    { title: "Account overview", href: "#overview", Icon: UserRound },
    { title: "Security & privacy", href: "#security", Icon: ShieldCheck },
    { title: "Notifications", href: "#notifications", Icon: Bell },
    { title: "Text messages", href: "#texts", Icon: Smartphone },
    { title: "Messenger sounds", href: "#messenger-sounds", Icon: Volume2 },
    { title: "Account & data", href: advanced ? "#account-actions" : "/account/advanced#account-actions", Icon: Settings2 },
  ];

  return <main className="min-h-screen bg-[linear-gradient(180deg,#f1faf6_0%,#f7f9fc_45%,#ffffff_100%)] px-4 py-6 pb-24 !text-slate-950 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="on-dark-surface relative isolate overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#0D5C3A] via-[#11756B] to-[#284D74] p-5 shadow-lg sm:p-8">
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 -z-10 size-80 rounded-full bg-white/10"/>
        <Link href={advanced ? "/account/settings" : "/"} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/15 px-3 text-sm font-bold !text-white hover:bg-white/25">
          <ArrowLeft size={17} /> {advanced ? "Account settings" : "SitGuru home"}
        </Link>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/25 bg-white/15 !text-white sm:size-16"><ShieldCheck size={32}/></div>
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-3xl font-black tracking-tight !text-white sm:text-4xl">{advanced ? "Advanced account settings" : "Account settings"}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 !text-emerald-50 sm:text-base">One account. Manage your privacy, communication preferences and access across every SitGuru workspace.</p>
          </div>
        </div>
      </header>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[245px_minmax(0,1fr)]">
        <aside className="min-w-0 self-start space-y-4 lg:sticky lg:top-24">
          <nav aria-label="Account settings sections" className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-3 lg:grid-cols-1">
            {nav.map(({ title, href, Icon }) => <Link key={href} href={href} className="flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold !text-slate-700 hover:bg-emerald-50 hover:!text-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-600"><Icon size={18} className="shrink-0" aria-hidden="true"/><span className="min-w-0 break-words">{title}</span></Link>)}
          </nav>
          <div className="hidden rounded-2xl border border-sky-200 bg-sky-50 p-4 lg:block">
            <CircleHelp size={22} className="text-sky-800"/>
            <h2 className="mt-2 font-black !text-slate-950">Need a hand?</h2>
            <p className="mt-1 text-sm !text-slate-600">Our team is here to help with your account.</p>
            <Link href="/contact?source=account-settings" className="mt-3 inline-flex items-center gap-1 text-sm font-bold !text-sky-800">Contact support <ArrowRight size={16}/></Link>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <section id="overview" className={panel}>
            <div className="flex flex-wrap items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-800"><UserRound size={24}/></span>
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-xl font-black !text-slate-950">{name}</h2>
                <p className="break-all text-sm !text-slate-600">{user.email || "No email connected"}</p>
                <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${user.email_confirmed_at ? "bg-emerald-100 !text-emerald-900" : "bg-amber-100 !text-amber-900"}`}>{user.email_confirmed_at ? "Email verified" : "Email not verified"}</span>
              </div>
            </div>
            {targets.length > 0 && <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-black !text-slate-950">Your workspaces</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {targets.map(target => <Link key={target.id} href={target.href} className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold !text-slate-800 hover:border-emerald-200 hover:bg-emerald-50">{target.label}<ArrowRight size={17} className="shrink-0 text-emerald-800"/></Link>)}
              </div>
            </div>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/account/staff-access" className={quickLink}><UsersRound size={17}/> Staff access requests</Link>
              <Link href="/help/account" className={quickLink}>Account help</Link>
            </div>
          </section>
          <section id="security" className={panel}>
            <div className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-800"><LockKeyhole size={24}/></span><div><h2 className="text-xl font-black !text-slate-950">Security & privacy</h2><p className="text-sm !text-slate-600">Protect your sign-in and personal information.</p></div></div>
            <div className="mt-4 divide-y divide-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0"><h3 className="font-bold !text-slate-950">Password recovery</h3><p className="text-sm !text-slate-600">Use the secure password reset flow.</p></div>
                <Link href="/forgot-password" className={quickLink}>Reset password <ArrowRight size={16}/></Link>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div><h3 className="font-bold !text-slate-950">Login email & recovery</h3><p className="text-sm !text-slate-600">Manage your login email or get help securing your account.</p></div>
                <Link href={roles.includes("parent") ? "/customer/dashboard/account-security" : "/contact?source=account-security"} className={quickLink}>{roles.includes("parent") ? "Account security" : "Get account help"} <ArrowRight size={16}/></Link>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <div><h3 className="font-bold !text-slate-950">Privacy & data rights</h3><p className="text-sm !text-slate-600">Review our policies or submit a personal data request.</p></div>
                <div className="flex flex-wrap gap-2"><Link href="/privacy" className={quickLink}>Privacy policy</Link><Link href={advanced ? "#account-actions" : "/account/advanced#account-actions"} className={quickLink}>Data requests</Link></div>
              </div>
            </div>
          </section>
          <AccountDeliveryPreferences />
          <TextPreferences />
          <MessengerSoundSettings />
          {advanced ? <AccountLifecycleRequests isGuru={hasGuru} /> : <section className={panel}>
            <h2 className="text-xl font-black !text-slate-950">Advanced account options</h2>
            <p className="mt-1 text-sm leading-6 !text-slate-600">Manage temporary breaks, account deletion requests and personal data requests.</p>
            <Link href="/account/advanced#account-actions" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D5C3A] px-4 py-2 text-sm font-black !text-white">Advanced settings <ArrowRight size={17}/></Link>
          </section>}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm !text-slate-700"><span>Questions about your account? We&apos;re happy to help.</span><Link href="/contact?source=account-settings" className={quickLink}>Contact SitGuru Support</Link></div>
        </div>
      </div>
    </div>
  </main>;
}
