"use server";

import { redirect } from "next/navigation";
import { recordPublisherVisit } from "@/lib/affiliates/publisher-visit";

export async function continuePublisherVisit(code: string, channel: unknown) {
  const medium = channel === "qr" || channel === "email" ? channel : "link";
  await recordPublisherVisit(code, medium).catch(() =>
    console.warn("[publisher link] tracking unavailable"),
  );
  redirect("/find-care");
}
