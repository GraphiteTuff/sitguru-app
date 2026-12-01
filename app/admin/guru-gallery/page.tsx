import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/admin/access";
import { isAdminPathAllowedForModules } from "@/lib/admin/portal-areas";
import type { GalleryStatus } from "@/lib/guru-gallery/policy";
import {
  countPendingGalleryItems,
  listGalleryForModeration,
  listGuruGalleryCompleteness,
} from "@/lib/guru-gallery/store";
import { moderateGuruGallery, moderateGuruGalleryBulk } from "@/app/admin/guru-gallery/actions";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? String(value[0] || "") : String(value || "");
}

function selectedStatus(value: string): GalleryStatus | "all" {
  if (value === "approved" || value === "rejected" || value === "all") return value;
  return "pending";
}

export default async function AdminGuruGalleryPage({ searchParams }: PageProps) {
  const identity = await getAdminIdentity();
  if (!identity?.canAccessAdmin) redirect("/admin/login");
  if (!isAdminPathAllowedForModules("/admin/guru-gallery", identity.modules)) redirect("/admin");

  const params = (await searchParams) || {};
  const status = selectedStatus(firstParam(params.status));
  const notice = firstParam(params.message);
  const noticeStatus = firstParam(params.review);
  const kindParam = firstParam(params.kind);
  const kind = kindParam === "photo" || kindParam === "video" ? kindParam : "all";
  const guruQuery = firstParam(params.guru).slice(0, 80);
  const from = firstParam(params.from).slice(0, 10);
  const to = firstParam(params.to).slice(0, 10);
  const [items, pendingCount] = await Promise.all([
    listGalleryForModeration(status, { kind, guru: guruQuery, from, to }).catch(() => null),
    countPendingGalleryItems().catch(() => 0),
  ]);
  const completeness = status === "all"
    ? await listGuruGalleryCompleteness().catch(() => [])
    : [];
  const incomplete = completeness
    .filter((entry) => entry.incomplete)
    .sort((a, b) => a.approvedPhotoCount - b.approvedPhotoCount)
    .slice(0, 40);
  const filters: { label: string; value: GalleryStatus | "all" }[] = [
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
    { label: "All", value: "all" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
      <header className="public-dark-section rounded-[2rem] bg-[#0D5C3A] p-5 sm:p-7" data-brand-green>
        <p className="text-xs font-black uppercase tracking-[0.16em] !text-emerald-100">Trust and safety</p>
        <h1 className="mt-2 text-3xl font-black !text-white">Life with Pets moderation</h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 !text-emerald-50">
          Review Life with Pets photographs and videos. New uploads stay pending until you approve them.
          Rejected and revoked media stay private, with your note sent back to the Guru.
          {pendingCount ? ` ${pendingCount} waiting for review.` : " Nothing is waiting for review."}
        </p>
      </header>

      {status === "all" && incomplete.length ? (
        <section className="rounded-[1.6rem] border border-amber-200 bg-amber-50 p-4 sm:p-5">
          <h2 className="text-lg font-black text-amber-950">Incomplete galleries</h2>
          <p className="mt-1 text-sm font-semibold text-amber-900">
            Gurus with few approved Life with Pets photographs.
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {incomplete.map((entry) => (
              <li key={entry.guruId} className="rounded-2xl border border-amber-100 bg-white px-3 py-3 text-sm">
                <p className="font-black text-slate-950">{entry.name}</p>
                <p className="mt-1 font-semibold text-slate-600">
                  {entry.approvedPhotoCount}/{entry.maxPhotos} approved · {entry.photoCount} managed
                  {entry.hasPrimary ? "" : " · missing primary"}
                </p>
                {entry.slug ? (
                  <Link href={`/guru/${entry.slug}`} className="mt-1 inline-block font-black text-[#0D5C3A]">
                    View public profile
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <form method="get" className="grid gap-3 rounded-[1.6rem] border border-emerald-100 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input type="hidden" name="status" value={status} />
        <label className="text-xs font-black uppercase tracking-wide text-slate-500">
          Guru
          <input
            name="guru"
            defaultValue={guruQuery}
            maxLength={80}
            placeholder="Name or profile link"
            className="mt-1 block min-h-11 w-full rounded-2xl border border-emerald-100 px-3 text-sm font-semibold normal-case tracking-normal text-slate-900"
          />
        </label>
        <label className="text-xs font-black uppercase tracking-wide text-slate-500">
          Media
          <select name="kind" defaultValue={kind} className="mt-1 block min-h-11 w-full rounded-2xl border border-emerald-100 px-3 text-sm font-semibold normal-case tracking-normal text-slate-900">
            <option value="all">Photos and videos</option>
            <option value="photo">Photographs</option>
            <option value="video">Videos</option>
          </select>
        </label>
        <label className="text-xs font-black uppercase tracking-wide text-slate-500">
          From
          <input type="date" name="from" defaultValue={from} className="mt-1 block min-h-11 w-full rounded-2xl border border-emerald-100 px-3 text-sm font-semibold text-slate-900" />
        </label>
        <label className="text-xs font-black uppercase tracking-wide text-slate-500">
          To
          <input type="date" name="to" defaultValue={to} className="mt-1 block min-h-11 w-full rounded-2xl border border-emerald-100 px-3 text-sm font-semibold text-slate-900" />
        </label>
        <button type="submit" className="inline-flex min-h-11 items-end justify-center self-end rounded-full bg-[#0D5C3A] px-4 text-sm font-black !text-white">
          Apply filters
        </button>
      </form>

      <form id="life-with-pets-bulk" action={moderateGuruGalleryBulk} className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-700">{pendingCount} pending review</p>
        <button type="submit" className="inline-flex min-h-11 items-center rounded-full border border-emerald-200 px-4 text-sm font-black text-[#0D5C3A]">
          Approve selected pending
        </button>
      </form>

      <nav className="flex flex-wrap gap-2" aria-label="Gallery review filters">
        {filters.map((filter) => (
          <Link
            key={filter.value}
            href={`/admin/guru-gallery?${new URLSearchParams({
              status: filter.value,
              ...(guruQuery ? { guru: guruQuery } : {}),
              ...(kind !== "all" ? { kind } : {}),
              ...(from ? { from } : {}),
              ...(to ? { to } : {}),
            }).toString()}`}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-black ${
              status === filter.value ? "bg-[#0D5C3A] !text-white" : "border border-emerald-200 text-[#0D5C3A]"
            }`}
            aria-current={status === filter.value ? "page" : undefined}
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {notice ? (
        <p className={`rounded-2xl px-4 py-3 text-sm font-bold ${noticeStatus === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-[#0D5C3A]"}`}>
          {notice}
        </p>
      ) : null}

      {items == null ? (
        <p className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm font-bold text-amber-900">
          Gallery submissions are not available yet. Apply the Life with Pets database migration, then refresh.
        </p>
      ) : null}

      {items && !items.length ? (
        <p className="rounded-3xl border border-emerald-100 bg-white p-5 text-sm font-semibold text-slate-600">
          Nothing in this queue.
        </p>
      ) : null}

      <ul className="grid gap-4">
        {(items || []).map((item) => (
          <li key={item.id} className="grid gap-4 rounded-[1.6rem] border border-emerald-100 bg-white p-4 shadow-sm lg:grid-cols-[240px_minmax(0,1fr)]">
            {item.playbackUrl ? (
              item.mediaKind === "video" ? (
                <video controls playsInline preload="metadata" src={item.playbackUrl} className="aspect-[4/3] w-full rounded-2xl bg-slate-950 object-contain" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.playbackUrl} alt="" className="aspect-[4/3] w-full rounded-2xl bg-slate-50 object-contain" />
              )
            ) : (
              <div className="grid aspect-[4/3] place-items-center rounded-2xl bg-slate-100 text-xs font-bold text-slate-500">Preview unavailable</div>
            )}
            <div>
              <h2 className="text-xl font-black text-slate-950">{item.guruName}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                {item.mediaKind} · {item.status}
                {item.guruSlug ? (
                  <>
                    {" · "}
                    <Link href={`/guru/${item.guruSlug}`} className="text-[#0D5C3A]">Public profile</Link>
                  </>
                ) : null}
              </p>
              {item.caption ? <p className="mt-3 text-sm font-semibold leading-6 text-slate-800">{item.caption}</p> : null}
              {item.moderationNote ? <p className="mt-2 text-sm font-semibold text-slate-600">Moderation feedback: {item.moderationNote}</p> : null}
              {item.moderatedAt ? (
                <p className="mt-1 text-xs font-semibold text-slate-500">Last review {new Date(item.moderatedAt).toLocaleString("en-US", { timeZone: "America/New_York" })} ET</p>
              ) : null}
              {item.status === "pending" ? (
                <label className="mt-3 flex min-h-11 items-center gap-2 text-sm font-bold text-slate-800">
                  <input form="life-with-pets-bulk" type="checkbox" name="ids" value={item.id} className="h-5 w-5" />
                  Include in bulk approval
                </label>
              ) : null}
              <form action={moderateGuruGallery} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={item.id} />
                <label className="block text-xs font-black uppercase tracking-wide text-slate-500" htmlFor={`note-${item.id}`}>
                  Feedback for the Guru
                </label>
                <textarea
                  id={`note-${item.id}`}
                  name="note"
                  rows={3}
                  maxLength={500}
                  defaultValue={item.moderationNote}
                  className="w-full rounded-2xl border border-emerald-100 px-3 py-2 text-sm font-semibold text-slate-900"
                  placeholder="Required when you reject. Tell them what to change."
                />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button type="submit" name="decision" value="approved" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#0D5C3A] px-5 text-sm font-black !text-white">
                    Approve
                  </button>
                  <button type="submit" name="decision" value="rejected" className="inline-flex min-h-12 items-center justify-center rounded-full border border-red-200 px-5 text-sm font-black text-red-700">
                    {item.status === "approved" ? "Revoke with feedback" : "Reject with feedback"}
                  </button>
                </div>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
