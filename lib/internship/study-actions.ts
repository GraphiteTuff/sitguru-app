"use server";

import {playbookChapters,recommendationStates} from "./growth-program-plan";
import { studyOpen } from "./study-access";
import { resourceTypes } from "./applied-growth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  currentAssignedIntern,
  requireGrowthActor,
  requireGrowthWorkplace,
} from "@/lib/admin/growth/workplace";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { findInternById } from "./queries";
import { campaignMetrics, lenses, rotations } from "./applied-growth";
import { CAPSTONE_WEEK_PLAN } from "./final-project";

function field(f: FormData, key: string) {
  return String(f.get(key) ?? "")
    .trim()
    .slice(0, 1600);
}
function refresh() {
  for (const path of [
    "/intern/final-project",
    "/intern",
    "/manager/milestones",
    "/admin/internship/playbook",
  ])
    revalidatePath(path);
}
export async function submitStudy(f: FormData) {
  const auth = await requireGrowthActor();
  const intern = await currentAssignedIntern();
  if (!auth.ok || auth.actor.kind !== "intern" || !intern || !studyOpen(intern))
    throw Error("An active approved internship is required.");
  const area = resourceTypes.find((x) => x === field(f, "area"));
  if (!area) throw Error("Choose a research area.");
  const campaign = field(f, "campaign");
  let campaignName = "";
  if (campaign) {
    const { data } = await supabaseAdmin
      .from("internship_campaigns")
      .select("name")
      .eq("id", campaign)
      .or(
        "intern_id.eq." +
          intern.id +
          ",primary_owner_intern_id.eq." +
          intern.id,
      )
      .maybeSingle();
    if (!data) throw Error("Choose one of your own campaigns.");
    campaignName = data.name;
  }
  const week = Number(field(f, "week"));
  const lens = lenses.find((l) => l === field(f, "lens"));
  const pillar = field(f, "pillar");
  const [hypothesis, audience, method, result, lesson, next] = [
    "hypothesis",
    "audience",
    "method",
    "result",
    "lesson",
    "next",
  ].map((k) => field(f, k));
  if (
    !Number.isInteger(week) ||
    week < 1 ||
    week > 15 ||
    !lens ||
    !["Social Media Growth", "Community Growth"].includes(pillar) ||
    ![hypothesis, audience, method, result, lesson, next].every(Boolean)
  )
    throw Error("Complete every research field.");
  const values = Array.from({ length: 5 }, (_, i) => field(f, "cost" + i));
  let outcome = result;
  if (values.every(Boolean)) {
    const [cost, visits, contacts, customers, contribution] =
      values.map(Number);
    const m = campaignMetrics(cost, visits, contacts, customers, contribution);
    if (!m) throw Error("Invalid campaign measurements.");
    outcome +=
      "\nCost $" +
      cost +
      " · " +
      visits +
      " visitors · " +
      contacts +
      " contacts · " +
      customers +
      " customers · $" +
      contribution +
      " monthly contribution each · Contact rate " +
      m.conversion +
      " · Acquisition cost " +
      m.acquisition +
      " · Payback " +
      m.payback;
  }
  const { error } = await supabaseAdmin.from("internship_experiments").insert({
    intern_id: intern.id,
    campaign_id: campaign || null,
    hypothesis,
    audience,
    action: [
      "Applied growth · Week " + week,
      rotations[week - 1][0],
      lens,
      pillar,
      area,
      campaignName,
      field(f, "assets"),
      audience,
      method,
    ]
      .filter(Boolean)
      .join(" · "),
    result: outcome,
    intern_reported_result: outcome,
    lesson,
    next_step: next,
    final_section: CAPSTONE_WEEK_PLAN[week - 1].section,
    included_in_final: false,
    verified_result: "",
  });
  if (error) throw Error("Unable to save research evidence.");
  refresh();
  redirect("/intern/final-project#research-history");
}

export async function reviewStudy(f: FormData) {
  const auth = await requireGrowthWorkplace("manager");
  if (!auth.ok) throw Error("Supervisor access required.");
  const intern = await findInternById(field(f, "student"));
  if (
    !intern ||
    (!auth.actor.isSuperUser && intern.managerUserId !== auth.actor.id)
  )
    throw Error("Assigned supervisor required.");
  const approved = field(f, "decision") === "approve";
  const summary = field(f, "summary");
  if (approved && !summary) throw Error("Provide a reviewed finding.");
  const share = approved && !intern.isTest && field(f, "publish") === "on";
  const chapter=playbookChapters.find(c=>c===field(f,"chapter"));
  const recommendation=recommendationStates.find(c=>c===field(f,"recommendation"));
  if(share && (!chapter||!recommendation)) throw Error("Choose a playbook chapter and recommendation status.");
  const edition=/^(Spring|Summer|Fall|Winter) 20\d{2}$/i.test(intern.semester||"") ? intern.semester : "Unassigned semester";
  const publishedPrefix=["Playbook", new Date().toISOString().slice(0,10), edition, chapter, recommendation].join(" • ")+" • ";
  const { error } = await supabaseAdmin
    .from("internship_experiments")
    .update({
      included_in_final: approved,
      verified_result: approved
        ? (share
            ? publishedPrefix
            : "Reviewed • ") + summary
        : "",
    })
    .eq("id", field(f, "study"))
    .eq("intern_id", intern.id)
    .like("action", "Applied growth · Week %")
    .select("id")
    .single();
  if (error) throw Error("Unable to update this study.");
  refresh();
}
