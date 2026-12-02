"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAffiliateStaff } from "./staff";
import { publisherTrackingConfigured } from "./publisher-visit";

const uuid = z.string().uuid();
const cents = z.string().regex(/^[1-9]\d{0,11}$/).transform(Number);
const requestSchema = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("post"), booking: uuid }),
  z.object({ intent: z.enum(["approve", "reconcile"]), ledger: uuid }),
  z.object({ intent: z.literal("batch"), affiliate: uuid }),
  z.object({
    intent: z.literal("record_payment"),
    batch: uuid,
    method: z.enum(["stripe", "paypal", "bank_transfer", "check"]),
    reference: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9_.:/-]{5,119}$/),
    received_cents: cents,
  }),
  z.object({ intent: z.literal("switches"), revision: z.coerce.number().int().positive() }),
]);

const path = "/admin/affiliates";

export async function submitPublisherFinanceAction(form: FormData) {
  const actor = await getAffiliateStaff("admin");
  if (!actor) redirect(path);
  const request = requestSchema.safeParse(Object.fromEntries(form));
  if (!request.success) redirect(path + "?finance=invalid#publisher-finance");
  const data = request.data;

  let rpc;
  if (data.intent === "switches") {
    const tracking = form.get("tracking") === "yes";
    if (!actor.isSuperUser || (tracking && !publisherTrackingConfigured())) {
      redirect(path + "?finance=controls_unavailable#publisher-finance");
    }
    rpc = await supabaseAdmin.rpc("update_affiliate_publisher_financial_controls", {
      actor: actor.id, expected_revision: data.revision, tracking_enabled: tracking,
      accrual_enabled: form.get("accrual") === "yes", payouts_enabled: form.get("payouts") === "yes",
    });
  } else if (data.intent === "post") {
    rpc = await supabaseAdmin.rpc("post_affiliate_publisher_commission", { target_booking: data.booking, actor: actor.id });
  } else if (data.intent === "approve" || data.intent === "reconcile") {
    rpc = await supabaseAdmin.rpc("review_affiliate_publisher_commission", {
      ledger_key: data.ledger, actor: actor.id, decision: data.intent,
    });
  } else if (data.intent === "batch") {
    rpc = await supabaseAdmin.rpc("queue_affiliate_publisher_payout", { affiliate_key: data.affiliate, actor: actor.id });
  } else if (data.intent === "record_payment") {
    rpc = await supabaseAdmin.rpc("record_affiliate_publisher_payout", {
      batch: data.batch, actor: actor.id, method: data.method, reference: data.reference, received_cents: data.received_cents,
    });
  } else {
    redirect(path + "?finance=invalid#publisher-finance");
  }

  if (rpc.error) {
    console.warn("[publisher finance] operation failed", rpc.error.code);
    redirect(path + "?finance=review_required#publisher-finance");
  }
  const outcome = typeof rpc.data === "string" ? rpc.data :
    typeof rpc.data?.status === "string" ? rpc.data.status : "saved";
  redirect(path + "?finance=" + encodeURIComponent(outcome) + "#publisher-finance");
}
