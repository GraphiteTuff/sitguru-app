"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { notifyHqInbound } from "@/lib/admin/customers/signup-alerts";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function acceptAffiliateAgreement(form: FormData) {
  const path = "/affiliate/dashboard";
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=%2Faffiliate%2Fdashboard");

  const agreement = z.string().uuid().safeParse(form.get("agreement"));
  if (!agreement.success || form.get("terms") !== "accepted") redirect(path + "?agreement=invalid");

  const { data, error } = await supabaseAdmin.rpc("accept_affiliate_publisher_agreement", {
    agreement_version: agreement.data,
    actor: user.id,
  });
  if (error) {
    if (error.code !== "42501" && error.code !== "40001") console.error("[affiliate agreement acceptance]", error.code);
    redirect(path + "?agreement=unavailable");
  }

  if (data === true) {
    await notifyHqInbound({
      type: "affiliate_agreement_accepted",
      title: "Affiliate agreement accepted",
      body: "A publisher accepted the agreement for their affiliate account.",
      href: "/admin/affiliates",
      subjectUserId: user.id,
    }).catch(() => console.warn("[affiliate agreements] HQ notification unavailable"));
  }
  redirect(path + "?agreement=accepted");
}
