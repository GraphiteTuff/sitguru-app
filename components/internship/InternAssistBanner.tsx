"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function InternAssistBanner() {
  const searchParams = useSearchParams();
  const viewId = String(searchParams?.get("view") || "").trim();
  if (!viewId) return null;

  return (
    <div
      role="status"
      className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950"
    >
      <p className="font-black">Helping in this intern’s portal</p>
      <p className="mt-1">
        You are seeing the same pages this intern sees. Work stays in SitGuru. Saved copies go to Microsoft 365.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          href={`/intern?view=${encodeURIComponent(viewId)}`}
          className="inline-flex min-h-11 items-center rounded-xl bg-[#0D5C3A] px-3 text-xs font-black !text-white"
        >
          Intern home
        </Link>
        <Link
          href={`/intern/work?view=${encodeURIComponent(viewId)}`}
          className="inline-flex min-h-11 items-center rounded-xl border border-amber-300 bg-white px-3 text-xs font-black text-amber-950"
        >
          Their work
        </Link>
        <Link
          href={`/intern/time?view=${encodeURIComponent(viewId)}`}
          className="inline-flex min-h-11 items-center rounded-xl border border-amber-300 bg-white px-3 text-xs font-black text-amber-950"
        >
          Their hours
        </Link>
      </div>
    </div>
  );
}
