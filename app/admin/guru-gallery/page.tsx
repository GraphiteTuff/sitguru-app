import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/admin/access";
import { isAdminPathAllowedForModules } from "@/lib/admin/portal-areas";
import type { GalleryStatus } from "@/lib/guru-gallery/policy";
import {
  listGalleryForModeration,
  listGuruGalleryCompleteness,
} from "@/lib/guru-gallery/store";
import { moderateGuruGallery } from "@/app/admin/guru-gallery/actions";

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
  const items = await listGalleryForModeration(status).catch(() => null);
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
        <h1 className="mt-2 text-3xl font-black !text-white">Guru Photo Gallery moderation</h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 !text-emerald-50">
          Review each Guru&apos;s gallery and primary photo. Approve media Pet Parents can see.
          Rejected media stays private, with your note sent back to the Guru. Actions are recorded in the audit log.
        </p>
      </header>

      {status === "all" && incomplete.length ? (
        <section className="rounded-[1.6rem] border border-amber-200 bg-amber-50 p-4 sm:p-5">
          <h2 className="text-lg font-black text-amber-950">Incomplete galleries</h2>
          <p className="mt-1 text-sm font-semibold text-amber-900">
            Gurus with few approved Life with Pets photos or without a featured/primary photo.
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

      <nav className="flex flex-wrap gap-2" aria-label="Gallery review filters">
        {filters.map((filter) => (
          <Link
            key={filter.value}
            href={`/admin/guru-gallery?status=${filter.value}`}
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
              {item.moderationNote ? <p className="mt-2 text-sm font-semibold text-slate-600">Previous note: {item.moderationNote}</p> : null}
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
                    Reject with feedback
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
