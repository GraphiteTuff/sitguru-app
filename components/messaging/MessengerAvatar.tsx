"use client";

import { useState, type ReactNode } from "react";

function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2)
    .map(part => part.charAt(0).toUpperCase()).join("") || "SG";
}

/** Keep real profile photos first and use initials even if an image fails to load. */
export default function MessengerAvatar({
  name,
  src,
  className = "h-10 w-10 text-xs",
  fallback,
}: {
  name: string;
  src?: string | null;
  className?: string;
  fallback?: ReactNode;
}) {
  const url = src?.trim() || "";
  const [failedUrl, setFailedUrl] = useState("");
  return (
    <span title={name} className={"relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 font-bold text-emerald-800 ring-1 ring-slate-200 " + className}>
      <span aria-hidden="true">{name.trim() ? initials(name) : fallback || "SG"}</span>
      {url && failedUrl !== url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={url} src={url} alt="" onError={() => setFailedUrl(url)} className="absolute inset-0 h-full w-full bg-white object-cover object-center" />
      ) : null}
    </span>
  );
}
