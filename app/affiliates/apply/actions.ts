"use server";

import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { applicationAcknowledgmentVersion, getAffiliatePublisherControls } from "@/lib/affiliates/program";
import { notifyHqPartnerApplication } from "@/lib/admin/customers/signup-alerts";
import { verifyTurnstileToken } from "@/lib/turnstile";

const submission = z.object({
  organization_name: z.string().trim().min(1).max(140),
  contact_name: z.string().trim().min(1).max(140),
  business_email: z.string().trim().toLowerCase().email().max(254),
  website: z.string().trim().url().max(500).refine((value) => /^https?:\/\//i.test(value)),
  organization_type: z.string().trim().min(1).max(100),
  social_channels: z.string().trim().max(1500),
  geographic_audience: z.string().trim().min(1).max(500),
  monthly_traffic: z.string().regex(/^\d{0,11}$/).transform((value) => value ? Number(value) : null)
    .refine((value) => value === null || value <= 10_000_000_000),
  promotional_methods: z.string().trim().min(1).max(2000),
  existing_affiliations: z.string().trim().max(2000),
  joining_reason: z.string().trim().min(1).max(3000),
  acknowledge: z.literal("yes"),
  challenge: z.string().min(1).max(2048),
});

type ApplicationState = { ok: boolean; message: string };

export async function submitAffiliateApplication(_previous: ApplicationState, form: FormData): Promise<ApplicationState> {
  const controls = await getAffiliatePublisherControls();
  if (!controls.public_visibility || !controls.public_enrollment) {
    return { ok: false, message: "Affiliate applications are currently closed." };
  }

  const parsed = submission.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: "Check the required fields and try again." };

  const { challenge, acknowledge, ...application } = parsed.data;
  if (acknowledge !== "yes" || !(await verifyTurnstileToken({ token: challenge, expectedAction: "affiliate-apply" })).success) {
    return { ok: false, message: "Complete the verification challenge and try again." };
  }

  const { data: id, error } = await supabaseAdmin.rpc("submit_affiliate_publisher_application", {
    application: { ...application, acknowledgment_version: applicationAcknowledgmentVersion },
  });
  if (error) {
    if (error.code === "42501") return { ok: false, message: "Affiliate applications are currently closed." };
    console.error("[affiliate intake]", error.code);
    return { ok: false, message: "The application could not be submitted. Try again later." };
  }

  if (id) {
    await notifyHqPartnerApplication({
      id,
      publisherIntake: true,
      applicantType: "affiliate",
      name: application.contact_name,
      businessName: application.organization_name,
      email: application.business_email,
      phone: "",
    }).catch(() => console.warn("[affiliate intake] HQ notification unavailable"));
  }
  return { ok: true, message: "Application received. SitGuru will review your information." };
}
