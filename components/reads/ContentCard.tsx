import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Play } from "lucide-react";
import DisclosureBadge from "@/components/reads/DisclosureBadge";
import type { ReadsContentDetail } from "@/lib/reads/types";

function hrefFor(item: ReadsContentDetail) {
  const map: Record<string, string> = {
    book: "books",
    magazine: "magazines",
    publication: "magazines",
    podcast: "podcasts",
    video: "videos",
    author: "authors",
    expert: "authors",
  };
  return `/reads/${map[item.content_type] || "books"}/${item.slug}`;
}

function cover(item: ReadsContentDetail) {
  return (
    item.image_url ||
    item.thumbnail_url ||
    item.book?.cover_image_url ||
    item.podcast?.episode_artwork_url ||
    item.publication?.logo_url ||
    item.person?.headshot_url ||
    null
  );
}

export default function ContentCard({
  item,
  compact = false,
  variant = "default",
}: {
  item: ReadsContentDetail;
  compact?: boolean;
  variant?: "default" | "cover" | "episode";
}) {
  const image = cover(item);
  const meta =
    item.book?.author_name ||
    item.podcast?.guest_name ||
    item.publication?.publication_name ||
    item.person?.credentials ||
    item.content_type;
  const publisher =
    item.publication?.website_url ||
    item.external_url ||
    item.book?.purchase_url ||
    null;

  if (variant === "cover") {
    return (
      <article className="group min-w-0">
        <Link href={hrefFor(item)} className="block">
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-orange-50 shadow-sm">
            {image ? (
              <Image
                src={image}
                alt=""
                fill
                className="object-contain transition duration-500 group-hover:scale-[1.03]"
                sizes="(max-width: 768px) 45vw, 220px"
              />
            ) : (
              <div className="flex h-full items-end p-4">
                <p className="text-sm font-black text-[#166534]">{item.title}</p>
              </div>
            )}
          </div>
          <h3 className="mt-3 text-sm font-black leading-snug text-[#0F2744] group-hover:text-[#166534]">
            {item.title}
          </h3>
          {item.publication?.issue_label ? (
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {item.publication.issue_label}
            </p>
          ) : null}
        </Link>
        {publisher ? (
          <a
            href={publisher}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-black text-[#166534] underline-offset-2 hover:underline"
          >
            Visit publisher <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
        ) : null}
      </article>
    );
  }

  const mediaClass =
    item.content_type === "video"
      ? "aspect-video"
      : item.content_type === "author" || item.content_type === "expert"
      ? "aspect-square"
      : variant === "episode"
      ? "aspect-square"
      : compact
        ? "aspect-[4/3]"
        : "aspect-[3/4] sm:aspect-[4/5]";

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-[0_10px_30px_rgba(13,92,58,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(13,92,58,0.12)]">
      <Link href={hrefFor(item)} className="block">
        <div
          className={`relative overflow-hidden bg-gradient-to-br from-emerald-50 to-orange-50 ${mediaClass}`}
        >
          {image ? (
            <Image
              src={image}
              alt=""
              fill
              className="object-contain transition duration-500 group-hover:scale-[1.03]"
              sizes="(max-width: 768px) 80vw, 280px"
            />
          ) : (
            <div className="flex h-full items-end p-4">
              <p className="text-sm font-black text-[#166534]">{item.title}</p>
            </div>
          )}
          {variant === "episode" ? (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#0D5C3A] px-3 py-1.5 text-xs font-black text-white">
              <Play className="h-3.5 w-3.5" aria-hidden /> {item.content_type==="video"?"Watch":"Listen"}
            </span>
          ) : null}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <DisclosureBadge label={item.disclosure_label} />
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
          {item.content_type}
        </p>
        <h3 className="text-sm font-extrabold leading-snug text-[#0F2744]">
          <Link href={hrefFor(item)} className="hover:text-[#166534]">
            {item.title}
          </Link>
        </h3>
        {meta ? (
          <p className="text-sm font-semibold text-slate-600">{meta}</p>
        ) : null}
        {item.editorial_summary || item.description ? (
          <p className="line-clamp-3 text-sm leading-6 text-slate-600">
            {item.editorial_summary || item.description}
          </p>
        ) : null}
        <div className="mt-auto pt-2">
          <Link
            href={hrefFor(item)}
            className="inline-flex text-sm font-black text-[#166534] underline-offset-4 hover:underline"
          >
            View details
          </Link>
        </div>
      </div>
    </article>
  );
}
