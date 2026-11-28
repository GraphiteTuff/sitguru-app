"use client";

import { useState } from "react";

export function PublisherLinkSharing({ url, emailUrl }: { url: string; emailUrl: string }) {
  const [feedback, setFeedback] = useState("");
  const actionClass = "inline-flex min-h-11 items-center rounded-xl border border-emerald-200 px-3 font-semibold text-emerald-900";

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Referral link copied.");
    } catch {
      setFeedback("Select and copy the referral link above.");
    }
  }

  async function share() {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: "Find pet care on SitGuru", url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setFeedback("Sharing could not open. You can copy the link instead.");
      }
    }
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={actionClass} onClick={copy}>Copy link</button>
        <button type="button" className={actionClass} onClick={share}>Share link</button>
        <a className={actionClass} href={"mailto:?" + new URLSearchParams({ subject: "Find pet care on SitGuru", body: emailUrl })}>Email link</a>
      </div>
      <p aria-live="polite" className="text-sm text-emerald-900">{feedback}</p>
    </div>
  );
}
