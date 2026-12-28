"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { loadInternPreviewIdentity } from "@/lib/internship/preview-identity-action";

export default function InternAssistBanner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const viewId = String(searchParams?.get("view") || "").trim();
  const [identity, setIdentity] = useState<{ id: string; name: string } | null>(null);
  const home = pathname === "/intern" || pathname === "/intern/";
  useEffect(() => {
    if (!viewId || home) return;
    let active = true;
    loadInternPreviewIdentity(viewId).then(result => { if (active) setIdentity(result); }).catch(() => { if (active) setIdentity(null); });
    return () => { active = false; };
  }, [viewId, home]);
  if (home || !viewId || identity?.id !== viewId) return null;
  return (
    <div role="status" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
      <p className="font-semibold">Student preview: <strong>{identity.name}</strong> · Your staff account is unchanged.</p>
      <Link href={`/intern?view=${encodeURIComponent(viewId)}`} className="inline-flex min-h-10 items-center rounded-lg bg-amber-200 px-3 text-xs font-black text-amber-950">Student dashboard</Link>
    </div>
  );
}
