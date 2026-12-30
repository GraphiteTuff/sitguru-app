import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileDown,
  LineChart,
  Megaphone,
  PawPrint,
  PenLine,
  Share2,
  Users,
  type LucideIcon,
} from "lucide-react";
import DeskPageHero from "@/components/manager/DeskPageHero";
import LiveResultsClock from "@/components/portal/LiveResultsClock";
import LiveSocialAutoRefresh from "@/components/portal/LiveSocialAutoRefresh";
import SocialSyncControl from "@/components/portal/SocialSyncControl";
import { refreshXFollowers } from "@/lib/x/refresh-action";
import { DESK_UI } from "@/lib/portal/desk-ui";
import type { LiveResultsData } from "@/lib/admin/growth/live-results";
import { channelConnectionPresentation } from "@/lib/social-intelligence/sync-all-policy";
import ChannelStatusPill, { CHANNEL_CONNECTION_STYLES } from "@/components/social-intelligence/ChannelStatusPill";

const PEOPLE_META = [
  {
    color: "#22C55E",
    wrap: "border-emerald-100 bg-[#F0FDF4]",
    icon: <Users size={18} />,
  },
  {
    color: "#3B82F6",
    wrap: "border-sky-100 bg-[#EFF6FF]",
    icon: <PawPrint size={18} />,
  },
  {
    color: "#A855F7",
    wrap: "border-violet-100 bg-[#F5F3FF]",
    icon: <Megaphone size={18} />,
  },
] as const;

function formatCount(value: number) {
  return value.toLocaleString("en-US");
}

export default function LiveResultsBoard({
  audience,
  data,
  canSyncSocials = false,
  canConnectTikTok = false,
  tiktokIsProduction = false,
  canConnectX = false,
  xIsStaging = false,
  xDailySync = false,
  tiktokNotice = "",
  xNotice = "",
}: {
  audience: "manager" | "intern";
  data: LiveResultsData;
  canSyncSocials?: boolean;
  canConnectTikTok?: boolean;
  tiktokIsProduction?: boolean;
  canConnectX?: boolean;
  xIsStaging?: boolean;
  xDailySync?: boolean;
  tiktokNotice?: string;
  xNotice?: string;
}) {
  const manager = audience === "manager";
  const base = manager ? "/manager" : "/intern";
  const actions: Array<{ href: string; label: string; tone: string; icon: LucideIcon }> = manager
    ? [
        { href: "/manager/content", label: "Create a Post", tone: "bg-[#ECFDF5] text-[#047857]", icon: PenLine },
        { href: "/manager/calendar", label: "View Calendar", tone: "bg-[#EFF6FF] text-[#1D4ED8]", icon: CalendarDays },
        { href: "/manager/metrics", label: "View Metrics", tone: "bg-[#F5F3FF] text-[#6D28D9]", icon: BarChart3 },
        { href: "/manager/analytics", label: "Export Report", tone: "bg-[#FFF7ED] text-[#C2410C]", icon: FileDown },
      ]
    : [
        { href: "/intern/work", label: "Create a Post", tone: "bg-[#ECFDF5] text-[#047857]", icon: PenLine },
        { href: "/intern/calendar", label: "View Calendar", tone: "bg-[#EFF6FF] text-[#1D4ED8]", icon: CalendarDays },
        { href: "/intern/metrics", label: "My Metrics & Insights", tone: "bg-[#F5F3FF] text-[#6D28D9]", icon: BarChart3 },
        { href: "/intern/growth", label: "Export Report", tone: "bg-[#FFF7ED] text-[#C2410C]", icon: FileDown },
      ];

  return (
    <div className="space-y-4 pb-28 lg:pb-8">
      <LiveSocialAutoRefresh intervalMs={60_000} />
      <DeskPageHero
        icon={<LineChart size={22} />}
        title="Live Results"
        subtitle={
          manager
            ? "People totals, public visits, and posts from SitGuru records."
            : "The same live people and visit totals, without customer names."
        }
        banner={manager ? "manager" : "intern"}
        quote={"Learn. Create.\nMake an impact.\nHappier pets.\nBrighter communities."}
      />
      {manager && tiktokNotice ? (
        <p role="status" className="rounded-2xl border border-sky-200 bg-sky-50 p-3 text-sm font-semibold text-sky-900">
          {tiktokNotice}
        </p>
      ) : null}

      {manager && xNotice ? (
        <p role="status" className="rounded-2xl border border-sky-200 bg-sky-50 p-3 text-sm font-semibold text-sky-900">
          {xNotice}
        </p>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-emerald-100 bg-[#F0FDF4] p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#166534]">This week</p>
          <p className="mt-2 flex items-center gap-2 text-lg font-black text-[#166534]">
            <CheckCircle2 size={18} /> {manager ? formatCount(data.reviewCount) : "Due"}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {manager ? "Posts waiting on review" : "Complete your weekly check-in"}
          </p>
          <Link href={manager ? "/manager/content" : `${base}/check-ins`} className="mt-2 inline-flex text-xs font-bold text-[#166534]">
            {manager ? "Open content →" : "Open check-in →"}
          </Link>
        </article>
        <article className="rounded-2xl border border-violet-100 bg-[#F5F3FF] p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#6D28D9]">Upcoming</p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-black text-[#6D28D9]">
            <ClipboardList size={18} /> {formatCount(data.upcomingEvents)}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {formatCount(data.laterPosts)} posts dated ahead
          </p>
        </article>
        <article className="rounded-2xl border border-amber-100 bg-[#FFFBEB] p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#B45309]">Tracked visits · last 14 days</p>
          <p className="mt-2 text-3xl font-black text-[#0F2744]">{formatCount(data.reach)}</p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {formatCount(data.reachThisWeek)} attributed visits this week
          </p>
        </article>
        <article className="rounded-2xl border border-rose-100 bg-[#FFF1F2] p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#BE123C]">Content posts</p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-black text-[#0F2744]">
            <Share2 size={18} className="text-[#E11D48]" /> {formatCount(data.posts)}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-600">
            {formatCount(data.postsThisWeek)} added this week
          </p>
        </article>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#2563EB]">Live SitGuru Results</p>
            <h2 className="text-2xl font-black text-[#0F2744]">People and social visits</h2>
            <p className="text-sm font-medium text-slate-500">
              People totals come from SitGuru. Social cards show verified API followers or YouTube subscribers when connected, with attributed website visits listed separately.
            </p>
          </div>
          <LiveResultsClock />
        </div>
        <h3 className="text-sm font-black text-[#0F2744]">People</h3>
        <div className="grid gap-3 lg:grid-cols-3">
          {data.people.map((card, index) => {
            const meta = PEOPLE_META[index];
            return (
              <article key={card.label} className={`rounded-2xl border p-4 ${meta?.wrap || ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wide text-slate-500">
                    {meta?.icon}
                    {card.label}
                  </p>
                  <span className={`text-xs font-bold ${card.tone === "up" ? "text-[#16A34A]" : "text-slate-500"}`}>
                    {card.badge}
                  </span>
                </div>
                <p className="mt-2 text-4xl font-black text-[#0F2744]">{formatCount(card.value)}</p>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase text-slate-400">Baseline</p>
                    <p className="text-xs font-semibold text-slate-600">{card.baseline}</p>
                    <p className="mt-2 text-xs font-bold text-[#0F2744]">{card.impact}</p>
                  </div>
                  <Bars values={card.weekly} color={card.color} />
                </div>
              </article>
            );
          })}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-[#0F2744]">Social</h3>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Official follower and subscriber snapshots · auto-refreshes on this page every minute
            </p>
          </div>
          {canSyncSocials && manager ? <SocialSyncControl /> : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          {data.social.map((card) => {
            const verified = card.verifiedStatus === "connected" && card.verifiedFollowers !== null;
            const status = channelConnectionPresentation(card.verifiedStatus, undefined, card.approvalPending);
            const style = CHANNEL_CONNECTION_STYLES[status.tone];
            const updatedAt = card.verifiedAt ? Date.parse(card.verifiedAt) : NaN;
            return (
              <article key={card.label} className={`rounded-2xl border p-4 shadow-sm ${style.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black uppercase tracking-wide" style={{ color: card.color }}>
                    {card.label}
                  </p>
                  <ChannelStatusPill tone={status.tone} label={status.label} />
                </div>
                <p className="mt-3 text-[10px] font-black uppercase tracking-wide text-slate-400">{card.label === "YouTube" ? "Subscribers" : "Followers"}</p>
                <p className="mt-1 text-3xl font-black tabular-nums text-[#0F2744]">
                  {verified && card.verifiedFollowers !== null ? formatCount(card.verifiedFollowers) : "—"}
                </p>
                <p className="mt-1 min-h-8 text-[11px] font-semibold text-slate-500">
                  {verified
                    ? card.verifiedFollowerDelta === null
                      ? "Verified by official social API"
                      : `${card.verifiedFollowerDelta >= 0 ? "+" : ""}${formatCount(card.verifiedFollowerDelta)} since first verified sync`
                    : card.verifiedStatus === "error"
                      ? "The last verified sync is stale"
                      : card.label === "YouTube" ? "Official subscriber count unavailable" : "Official follower count unavailable"}
                </p>
                {card.accountLabel && (
                  <p className="truncate text-[11px] font-semibold text-slate-500">{card.accountLabel}</p>
                )}
                {manager && card.label === "YouTube" ? (
                  <Link href="/manager/metrics?view=social-intelligence&platform=youtube&preset=last_365" className="mt-2 inline-flex min-h-9 items-center rounded-lg border border-blue-200 bg-white px-3 text-xs font-bold text-blue-900 hover:bg-blue-50">View YouTube video analytics</Link>
                ) : null}
                {canConnectTikTok && manager && card.label === "TikTok" ? (
                  <Link
                    href="/api/integrations/tiktok/start"
                    className="mt-2 inline-flex min-h-9 items-center rounded-lg border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-800 hover:bg-sky-100"
                  >
                    {tiktokIsProduction ? "Connect TikTok (production)" : "Connect TikTok (sandbox)"}
                  </Link>
                ) : null}
                {canConnectX && manager && card.label === "X" && (!card.accountLabel || !verified) ? (
                  <Link
                    href="/api/integrations/x/start"
                    className="mt-2 inline-flex min-h-9 items-center rounded-lg border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-800 hover:bg-sky-100"
                  >
                    {card.accountLabel ? "Reconnect X" : "Connect X"}{xIsStaging ? " (staging)" : ""}
                  </Link>
                ) : null}
                {canConnectX && manager && card.label === "X" && Boolean(card.accountLabel) && !xDailySync ? (
                  <form action={refreshXFollowers} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                    <label className="flex items-start gap-2 text-[11px] font-medium leading-relaxed text-slate-600">
                      <input name="confirm" type="checkbox" value="yes" required className="mt-0.5" />
                      Approve one X follower lookup (may use API credits)
                    </label>
                    <button type="submit" className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-900 hover:bg-blue-100">
                      Refresh X followers
                    </button>
                    <p className="text-[10px] text-slate-500">Manual lookup uses credits and is available only when daily synchronization is off.</p>
                  </form>
                ) : null}
                {card.label === "X" && xDailySync ? <p className="mt-2 text-[11px] font-medium text-slate-600">Founder-approved daily sync · up to 10 recent posts · no page-triggered paid requests.</p> : null}
                {verified && Number.isFinite(updatedAt) && (
                  <p className="mt-1 text-[10px] text-slate-400">
                    Synced {new Date(updatedAt).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "short", timeStyle: "short" })} ET
                  </p>
                )}
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <p className="text-[11px] font-bold text-slate-700">
                      {formatCount(card.value)} attributed visits · last 14 days
                    </p>
                    <p className={`text-[10px] font-bold ${card.tone === "up" ? "text-[#16A34A]" : "text-slate-500"}`}>
                      {card.badge}
                    </p>
                  </div>
                  <Bars values={card.weekly} color={card.color} />
                  <p className="mt-1 text-[10px] font-medium text-slate-400">First-party site visits, not platform impressions</p>
                </div>
              </article>
            );
          })}
        </div>
        <p className="text-xs font-medium text-slate-500">
          Facebook &amp; Instagram refresh in the background about every 15 minutes.
          TikTok uses authorized snapshots when available; X follows a separate founder-approved usage budget. Page refreshes never trigger paid X requests.
          YouTube uses verified public subscriber snapshots; video views, likes and comments are available in Social Intelligence.
        </p>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(220px,0.7fr)]">
        <article className={`${DESK_UI.card} p-4 sm:p-5`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#0F2744]">New this week</h2>
            <Link href={`${base}/metrics`} className="text-xs font-bold text-[#2563EB]">
              View Details →
            </Link>
          </div>
          <div className="mt-2 flex gap-4 text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#22C55E]" /> Pet Parents</span>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#3B82F6]" /> Gurus</span>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-[#A855F7]" /> Ambassadors</span>
          </div>
          <WeekChart data={data} />
        </article>
        <article className={`${DESK_UI.card} p-4 sm:p-5`}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#0F2744]">Latest content</h2>
            <Link href={manager ? "/manager/content" : "/intern/work"} className="text-xs font-bold text-[#2563EB]">
              View All →
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {data.content.length ? (
              data.content.map((item) => (
                <li key={`${item.title}-${item.detail}`} className="flex gap-3">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-xs font-black text-[#3730A3]">
                    {item.mark}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-[#0F2744]">{item.title}</span>
                    <span className="text-xs font-medium text-slate-500">{item.detail}</span>
                  </span>
                </li>
              ))
            ) : (
              <li className="text-sm font-medium text-slate-500">No posts are on the content calendar yet.</li>
            )}
          </ul>
        </article>
        <article className={`${DESK_UI.card} p-4 sm:p-5`}>
          <h2 className="text-lg font-black text-[#0F2744]">Quick Actions</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {actions.map((action) => (
              <Link key={action.label} href={action.href} className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl text-center text-sm font-bold ${action.tone}`}>
                <action.icon size={18} />
                {action.label}
              </Link>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}

function Bars({ values, color }: { values: readonly number[]; color: string }) {
  const max = Math.max(...values, 1);
  return (
    <span className="flex h-10 items-end gap-1" aria-hidden>
      {values.map((value, index) => (
        <span
          key={`${value}-${index}`}
          className="w-1.5 rounded-sm"
          title={index === 0 ? `Last week ${value}` : `This week ${value}`}
          style={{ height: `${Math.max(12, (value / max) * 100)}%`, background: color }}
        />
      ))}
    </span>
  );
}

function WeekChart({ data }: { data: LiveResultsData }) {
  const series = [
    { color: "#22C55E", values: data.weeklyNew.petParents },
    { color: "#3B82F6", values: data.weeklyNew.gurus },
    { color: "#A855F7", values: data.weeklyNew.ambassadors },
  ];
  const max = Math.max(...series.flatMap((item) => [...item.values]), 1);
  const line = (points: readonly number[], color: string) => {
    const d = points
      .map((value, index) => {
        const x = points.length === 1 ? 160 : (index / (points.length - 1)) * 300 + 8;
        const y = 110 - (value / max) * 90;
        return `${index === 0 ? "M" : "L"}${x} ${y}`;
      })
      .join(" ");
    return <path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />;
  };
  return (
    <div className="mt-4">
      <svg viewBox="0 0 320 130" className="h-44 w-full" role="img" aria-label="New people last week and this week">
        {[20, 50, 80, 110].map((y) => (
          <line key={y} x1="8" x2="312" y1={y} y2={y} stroke="#E2E8F0" />
        ))}
        {series.map((item) => (
          <g key={item.color}>{line(item.values, item.color)}</g>
        ))}
      </svg>
      <div className="grid grid-cols-2 text-center text-[10px] font-semibold text-slate-400">
        <span>Last week</span>
        <span>This week</span>
      </div>
    </div>
  );
}
