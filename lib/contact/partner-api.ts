/**
 * Client partnership inquiry helper.
 * Posts through the existing `/api/contact` pipeline (Supabase + notify).
 */

export type PartnershipPartnerType =
  | "parent"
  | "guru"
  | "ambassador"
  | "partner"
  | "investor";

export type PartnershipPayload = {
  partnerType: PartnershipPartnerType;
  fullName: string;
  email: string;
  phone?: string;
  zipCode?: string;
  message: string;
  ambassadorCode?: string;
  organization?: string;
  partnerCategory?: string;
  programInterest?: string;
  urgentMedia?: boolean;
  source?: string;
  pagePath?: string;
  referralCode?: string;
};

export type PartnershipSubmitResult = {
  success: boolean;
  error?: string;
};

function partnerToTopic(partnerType: PartnershipPartnerType) {
  if (partnerType === "parent") return "pet-parent";
  if (partnerType === "guru") return "guru";
  if (partnerType === "ambassador") return "ambassadors";
  if (partnerType === "partner") return "partners";
  return "investors";
}

function buildMessage(payload: PartnershipPayload) {
  const parts = [payload.message.trim()];

  if (payload.organization?.trim()) {
    // Always surface org for partners-landing / investor / community tracks.
    if (
      payload.partnerType !== "investor" &&
      payload.partnerType !== "ambassador" &&
      payload.partnerType !== "partner"
    ) {
      parts.push(`Organization: ${payload.organization.trim()}`);
    }
  }

  if (payload.partnerType === "parent" && payload.zipCode?.trim()) {
    parts.push(`ZIP: ${payload.zipCode.trim()}`);
  }
  if (payload.partnerType === "ambassador") {
    if (payload.ambassadorCode?.trim()) {
      parts.push(
        `Ambassador code preference: ${payload.ambassadorCode.trim()}`,
      );
    }
    if (payload.organization?.trim()) {
      parts.push(`Organization/School: ${payload.organization.trim()}`);
    }
  }
  if (payload.partnerType === "partner") {
    if (payload.partnerCategory?.trim()) {
      parts.push(`Partner type: ${payload.partnerCategory.trim()}`);
    }
    if (payload.organization?.trim()) {
      parts.push(`Organization: ${payload.organization.trim()}`);
    }
    parts.push("Inquiry type: Partnership Request");
  }
  if (payload.partnerType === "investor") {
    if (payload.organization?.trim()) {
      parts.push(`Organization / Firm: ${payload.organization.trim()}`);
    }
    if (payload.urgentMedia) {
      parts.push("URGENT MEDIA DEADLINE requested");
    }
  }

  return parts.filter(Boolean).join("\n\n");
}

/** Submit a partnership inquiry through SitGuru contact routing. */
export async function submitPartnershipInquiry(
  payload: PartnershipPayload,
): Promise<PartnershipSubmitResult> {
  const topic = partnerToTopic(payload.partnerType);
  const response = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: payload.fullName.trim() || payload.organization?.trim(),
      organization: payload.organization?.trim() || undefined,
      email: payload.email.trim(),
      phone: payload.phone?.trim() || payload.zipCode?.trim() || undefined,
      topic,
      programInterest:
        payload.partnerType === "ambassador"
          ? payload.programInterest || ""
          : payload.partnerType === "partner"
            ? payload.partnerCategory || "Partnership Request"
            : "",
      message: buildMessage(payload),
      source: payload.source || "contact-page",
      pagePath:
        payload.pagePath ||
        (typeof window !== "undefined" ? window.location.pathname : "/contact"),
      trafficSource:
        typeof window !== "undefined" ? window.location.hostname : "unknown",
      referralCode: payload.referralCode?.trim() || undefined,
    }),
  });

  const body = await response.json().catch(() => null);
  if (!response.ok || body?.ok !== true) {
    return {
      success: false,
      error:
        (body && typeof body.error === "string" && body.error) ||
        "Unable to submit right now. Please try again.",
    };
  }

  return { success: true };
}
