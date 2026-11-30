"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PawIcon } from "@/components/ui/PawIcon";
import { supabase } from "@/lib/supabase";
import type { GalleryItem, OwnerGalleryResponse } from "@/lib/guru-gallery/types";

type GuruLifeGalleryManagerProps = {
  displayName: string;
  initialGallery: OwnerGalleryResponse;
  initialError?: string;
  publicSlug?: string;
  embedded?: boolean;
};

const EMPTY: OwnerGalleryResponse = {
  items: [],
  limits: {
    photos: { used: 0, max: 20 },
    videos: { used: 0, max: 5 },
  },
};

async function readJson(response: Response) {
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) {
    throw new Error(payload?.error || "We could not update Life with Pets.");
  }
  return payload;
}

function captionsFor(gallery: OwnerGalleryResponse) {
  return Object.fromEntries(gallery.items.map((item) => [item.id, item.caption]));
}

export default function GuruLifeGalleryManager({
  displayName,
  initialGallery,
  initialError = "",
  publicSlug = "",
  embedded = false,
}: GuruLifeGalleryManagerProps) {
  const photoRef = useRef<HTMLInputElement | null>(null);
  const replaceRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const replaceId = useRef("");
  const dragId = useRef("");
  const [gallery, setGallery] = useState<OwnerGalleryResponse>(initialGallery);
  const [captions, setCaptions] = useState<Record<string, string>>(() => captionsFor(initialGallery));
  const [busyId, setBusyId] = useState("");
  const [uploadProgress, setUploadProgress] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(initialError);
  const [pendingDelete, setPendingDelete] = useState("");

  async function load() {
    const response = await fetch("/api/guru/gallery", { cache: "no-store" });
    const payload = (await readJson(response)) as OwnerGalleryResponse | null;
    const next = payload && Array.isArray(payload.items) ? payload : EMPTY;
    setGallery(next);
    setCaptions(captionsFor(next));
  }

  async function upload(file: File | undefined, caption: string, label = "file", replacingItemId = "") {
    if (!file) return;
    setMessage("");
    setError("");
    setBusyId(replacingItemId || "upload");
    setUploadProgress(`Preparing ${label}…`);
    try {
      const ticketResponse = await fetch("/api/guru/gallery/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mimeType: file.type,
          fileSize: file.size,
          fileName: file.name,
          replacingItemId: replacingItemId || undefined,
        }),
      });
      const ticket = (await readJson(ticketResponse)) as {
        bucket?: string;
        path?: string;
        token?: string;
      } | null;
      if (!ticket?.bucket || !ticket.path || !ticket.token) {
        throw new Error("We could not start that upload.");
      }
      setUploadProgress(`Uploading ${label}…`);
      const uploaded = await supabase.storage.from(ticket.bucket).uploadToSignedUrl(ticket.path, ticket.token, file, {
        contentType: file.type || undefined,
        upsert: false,
      });
      if (uploaded.error) throw new Error(uploaded.error.message);
      setUploadProgress(`Saving ${label}…`);
      const saved = await fetch(replacingItemId ? `/api/guru/gallery/${replacingItemId}` : "/api/guru/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: ticket.path, caption }),
      });
      await readJson(saved);
      await load();
      setMessage(
        replacingItemId
          ? "Photo replaced. Pet Parents will see it after SitGuru approves it."
          : "Uploaded. Pet Parents will see it after SitGuru approves it.",
      );
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "We could not upload that file.");
    } finally {
      setBusyId("");
      setUploadProgress("");
      if (photoRef.current) photoRef.current.value = "";
      if (replaceRef.current) replaceRef.current.value = "";
      if (videoRef.current) videoRef.current.value = "";
      replaceId.current = "";
    }
  }

  async function uploadMany(files: File[]) {
    for (let index = 0; index < files.length; index += 1) {
      await upload(files[index], "", `${index + 1} of ${files.length}`);
    }
  }

  async function saveCaption(item: GalleryItem) {
    setBusyId(item.id);
    setError("");
    setMessage("");
    setUploadProgress("Saving caption…");
    try {
      const response = await fetch(`/api/guru/gallery/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption: captions[item.id] || "" }),
      });
      await readJson(response);
      await load();
      setMessage(
        item.status === "approved"
          ? "Caption saved. SitGuru will re-review before it shows publicly again."
          : "Caption saved.",
      );
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "We could not save that caption.");
    } finally {
      setBusyId("");
      setUploadProgress("");
    }
  }

  async function setCover(item: GalleryItem) {
    setBusyId(item.id);
    setError("");
    try {
      const response = await fetch(`/api/guru/gallery/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCover: true }),
      });
      await readJson(response);
      await load();
      setMessage("Featured photograph updated. Your profile photo stays the same.");
    } catch (coverError) {
      setError(coverError instanceof Error ? coverError.message : "We could not update the featured photo.");
    } finally {
      setBusyId("");
    }
  }

  async function persistOrder(ordered: GalleryItem[]) {
    setBusyId("order");
    setError("");
    try {
      const response = await fetch("/api/guru/gallery/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: ordered.map((entry) => entry.id) }),
      });
      const payload = (await readJson(response)) as OwnerGalleryResponse | null;
      if (payload?.items) {
        setGallery(payload);
        setCaptions(Object.fromEntries(payload.items.map((entry) => [entry.id, entry.caption])));
      }
      setMessage("Gallery order saved.");
    } catch (orderError) {
      setError(orderError instanceof Error ? orderError.message : "We could not reorder that media.");
      await load();
    } finally {
      setBusyId("");
    }
  }

  async function move(item: GalleryItem, direction: -1 | 1) {
    const index = gallery.items.findIndex((entry) => entry.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= gallery.items.length) return;
    const ordered = [...gallery.items];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);
    setGallery((current) => ({ ...current, items: ordered }));
    await persistOrder(ordered);
  }

  async function onDrop(targetId: string) {
    const fromId = dragId.current;
    dragId.current = "";
    if (!fromId || fromId === targetId) return;
    const from = gallery.items.findIndex((item) => item.id === fromId);
    const to = gallery.items.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0) return;
    const ordered = [...gallery.items];
    const [moved] = ordered.splice(from, 1);
    ordered.splice(to, 0, moved);
    setGallery((current) => ({ ...current, items: ordered }));
    await persistOrder(ordered);
  }

  async function remove(item: GalleryItem) {
    setBusyId(item.id);
    setError("");
    try {
      const response = await fetch(`/api/guru/gallery/${item.id}`, { method: "DELETE" });
      await readJson(response);
      setPendingDelete("");
      await load();
      setMessage("Deleted from your gallery.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "We could not delete that file.");
    } finally {
      setBusyId("");
    }
  }

  const uploading = busyId === "upload";

  const Heading = embedded ? "h2" : "h1";

  return (
    <section id="my-photo-gallery" className="rounded-[1.8rem] border border-emerald-100 bg-white p-4 shadow-sm sm:p-6">
      <p className="text-xs font-black uppercase tracking-[0.16em] text-[#0D5C3A]">Guru dashboard</p>
      <Heading className="mt-2 text-3xl font-black text-slate-950">Life with Pets</Heading>
      <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-slate-600">
        Get to know your Guru and their love for animals. {displayName}, add up to {gallery.limits.photos.max} photos
        and {gallery.limits.videos.max} videos. Your profile photo stays separate. Pet Parents only see approved media.
      </p>
      <p className="mt-3 text-sm font-black text-slate-800">
        {gallery.limits.photos.used} of {gallery.limits.photos.max} photos · {gallery.limits.videos.used}/
        {gallery.limits.videos.max} videos
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          disabled={uploading || gallery.limits.photos.used >= gallery.limits.photos.max}
          onClick={() => photoRef.current?.click()}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0D5C3A] px-5 text-sm font-black !text-white disabled:opacity-60"
        >
          {uploading ? <PawIcon size={18} contrast="dark" className="animate-spin" /> : null}
          {uploading ? "Uploading…" : "Add Photo"}
        </button>
        <button
          type="button"
          disabled={uploading || gallery.limits.videos.used >= gallery.limits.videos.max}
          onClick={() => videoRef.current?.click()}
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-emerald-200 px-5 text-sm font-black text-[#0D5C3A] disabled:opacity-60"
        >
          Add video
        </button>
        {publicSlug ? (
          <Link
            href={`/guru/${encodeURIComponent(publicSlug)}#guru-photos`}
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-200 px-5 text-sm font-black text-slate-700"
            target="_blank"
          >
            Preview public gallery
          </Link>
        ) : null}
        <Link href="/guru/dashboard/profile#my-photo-gallery" className="inline-flex min-h-12 items-center justify-center rounded-full px-4 text-sm font-black text-slate-600">
          Profile settings
        </Link>
        <Link href="/guru/dashboard" className="inline-flex min-h-12 items-center justify-center rounded-full px-4 text-sm font-black text-slate-600">
          Back to dashboard
        </Link>
      </div>
      <input
        ref={photoRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple
        capture="environment"
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files || []);
          void uploadMany(files);
        }}
      />
      <input
        ref={replaceRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          const itemId = replaceId.current;
          if (!file || !itemId) return;
          void upload(file, "", "replacement", itemId);
        }}
      />
      <input
        ref={videoRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        className="hidden"
        onChange={(event) => upload(event.target.files?.[0], "")}
      />
      {busyId || uploadProgress ? (
        <p className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-[#0D5C3A]" role="status">
          <PawIcon size={18} contrast="light" className="animate-spin" />
          {uploadProgress || "Saving your gallery…"}
        </p>
      ) : null}
      {message ? <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-[#0D5C3A]">{message}</p> : null}
      {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p> : null}
      {gallery.limits.photos.used >= gallery.limits.photos.max ? (
        <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900">
          Photo limit reached ({gallery.limits.photos.max}). Delete one before adding another.
        </p>
      ) : null}
      {!gallery.items.length ? (
        <p className="mt-6 rounded-2xl bg-slate-50 px-4 py-4 text-sm font-semibold text-slate-600">
          No gallery photos yet. Add a clear photo of you with pets.
        </p>
      ) : (
        <p className="mt-5 text-xs font-semibold text-slate-500">
          Drag cards to rearrange on desktop, or use Move up / Move down on mobile.
        </p>
      )}
      <ul className="mt-3 grid gap-4">
        {gallery.items.map((item, index) => (
          <li
            key={item.id}
            draggable={busyId !== "order"}
            onDragStart={() => {
              dragId.current = item.id;
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              void onDrop(item.id);
            }}
            className="grid gap-4 rounded-3xl border border-emerald-100 p-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:p-4"
          >
            {item.mediaKind === "video" ? (
              item.playbackUrl ? (
                <video controls playsInline preload="metadata" src={item.playbackUrl} className="aspect-[4/3] w-full rounded-2xl bg-slate-950 object-contain" />
              ) : (
                <div className="grid aspect-[4/3] place-items-center rounded-2xl bg-slate-100 text-xs font-bold text-slate-500">Preview unavailable</div>
              )
            ) : item.playbackUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.playbackUrl} alt={item.caption || "Gallery preview"} className="aspect-[4/3] w-full rounded-2xl bg-slate-50 object-contain" />
            ) : (
              <div className="grid aspect-[4/3] place-items-center rounded-2xl bg-slate-100 text-xs font-bold text-slate-500">Preview unavailable</div>
            )}
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black uppercase tracking-wide text-slate-700">{item.mediaKind}</span>
                <span className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-wide ${item.status === "approved" ? "bg-emerald-50 text-[#0D5C3A]" : item.status === "rejected" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>
                  {item.status === "pending" ? "Pending Review" : item.status}
                </span>
                {item.isCover ? <span className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-black uppercase tracking-wide !text-white">Featured</span> : null}
              </div>
              {item.moderationNote ? <p className="mt-3 text-sm font-semibold leading-6 text-slate-700">SitGuru feedback: {item.moderationNote}</p> : null}
              <label className="mt-3 block text-xs font-black uppercase tracking-wide text-slate-500" htmlFor={`caption-${item.id}`}>
                Caption
              </label>
              <textarea
                id={`caption-${item.id}`}
                value={captions[item.id] || ""}
                maxLength={180}
                rows={2}
                onChange={(event) => setCaptions((current) => ({ ...current, [item.id]: event.target.value }))}
                className="mt-1 w-full rounded-2xl border border-emerald-100 px-3 py-2 text-sm font-semibold text-slate-900"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busyId === item.id} onClick={() => saveCaption(item)} className="inline-flex min-h-11 items-center rounded-full bg-[#0D5C3A] px-4 text-xs font-black !text-white disabled:opacity-60">
                  Save caption
                </button>
                {item.mediaKind === "photo" && !item.isCover ? (
                  <button type="button" disabled={busyId === item.id} onClick={() => setCover(item)} className="inline-flex min-h-11 items-center rounded-full border border-emerald-200 px-4 text-xs font-black text-[#0D5C3A] disabled:opacity-60">
                    Set featured
                  </button>
                ) : null}
                {item.mediaKind === "photo" ? (
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => {
                      replaceId.current = item.id;
                      replaceRef.current?.click();
                    }}
                    className="inline-flex min-h-11 items-center rounded-full border border-emerald-200 px-4 text-xs font-black text-[#0D5C3A] disabled:opacity-60"
                  >
                    Replace
                  </button>
                ) : null}
                <button type="button" aria-label={`Move ${item.caption || "photo"} up`} disabled={busyId === item.id || busyId === "order" || index === 0} onClick={() => move(item, -1)} className="inline-flex min-h-11 items-center rounded-full border border-slate-200 px-4 text-xs font-black text-slate-700 disabled:opacity-40">
                  Move up
                </button>
                <button type="button" aria-label={`Move ${item.caption || "photo"} down`} disabled={busyId === item.id || busyId === "order" || index === gallery.items.length - 1} onClick={() => move(item, 1)} className="inline-flex min-h-11 items-center rounded-full border border-slate-200 px-4 text-xs font-black text-slate-700 disabled:opacity-40">
                  Move down
                </button>
                {pendingDelete === item.id ? (
                  <button type="button" disabled={busyId === item.id} onClick={() => remove(item)} className="inline-flex min-h-11 items-center rounded-full bg-red-600 px-4 text-xs font-black !text-white disabled:opacity-60">
                    Confirm delete
                  </button>
                ) : (
                  <button type="button" disabled={busyId === item.id} onClick={() => setPendingDelete(item.id)} className="inline-flex min-h-11 items-center rounded-full border border-red-200 px-4 text-xs font-black text-red-700 disabled:opacity-60">
                    Delete
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MyPhotoGallerySection({
  displayName,
  publicSlug,
}: {
  displayName: string;
  publicSlug: string;
}) {
  const [gallery, setGallery] = useState<OwnerGalleryResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/guru/gallery", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as (OwnerGalleryResponse & { error?: string }) | null;
        if (!response.ok) throw new Error(payload?.error || "We could not load your photo gallery.");
        return payload;
      })
      .then((payload) => {
        if (cancelled || !payload?.items) return;
        setGallery(payload);
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "We could not load your photo gallery.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!gallery) {
    return (
      <section id="my-photo-gallery" className="rounded-[1.5rem] border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-xl font-extrabold text-slate-950">Life with Pets</h2>
        <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">Get to know your Guru and their love for animals.</p>
        {error ? (
          <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>
        ) : (
          <p className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#0D5C3A]" role="status">
            <PawIcon size={18} contrast="light" className="animate-spin" />
            Loading your gallery…
          </p>
        )}
      </section>
    );
  }

  return (
    <GuruLifeGalleryManager
      displayName={displayName}
      embedded
      initialError={error}
      initialGallery={gallery}
      publicSlug={publicSlug}
    />
  );
}
