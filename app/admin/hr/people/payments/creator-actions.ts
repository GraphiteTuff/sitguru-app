"use server";

import { revalidatePath } from "next/cache";
import { getAdminIdentity } from "@/lib/admin/access";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

export async function updateCreatorPayment(form: FormData) {
  const actor = await getAdminIdentity();
  if (!actor?.canAccessAdmin || !(actor.isSuperUser || actor.canAccessFinancials ||
      ["hr_admin", "operations_admin"].includes(actor.role))) throw new Error("Finance access required.");

  const period = String(form.get("period"));
  const now = new Date().toISOString();
  const operation = form.get("operation");
  const table = db.from("creator_payment_periods");
  let update;
  if (operation === "approve") {
    const count = String(form.get("count") ?? "");
    if (!/^\d{1,7}$/.test(count) || Number(count) > 1000000) throw new Error("Invalid membership count.");
    update = table.update({ approved_at: now, approved_by: actor.id, membership_count: Number(count) })
      .is("approved_at", null);
  } else if (operation === "paid") {
    const reference = String(form.get("reference") ?? "").trim();
    if (!reference || reference.length > 128) throw new Error("Enter the completed PayPal transaction reference.");
    update = table.update({ paid_at: now, paid_by: actor.id, paypal_reference: reference })
      .not("approved_at", "is", null).is("paid_at", null);
  } else throw new Error("Invalid payment action.");
  const { error } = await update.eq("creator_slug", "coach-t").eq("period", period);
  if (error) throw new Error("Could not save payment. Check the PayPal reference and try again.");
  for (const path of ["/admin/hr/people/payments", "/manager/creators", "/reads/creators/studio"]) revalidatePath(path);
}
