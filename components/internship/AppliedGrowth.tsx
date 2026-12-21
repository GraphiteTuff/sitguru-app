"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  focusProjects,
  resourceTypes,
  rotations,
  lenses,
  campaignMetrics,
} from "@/lib/internship/applied-growth";
import { CAPSTONE_WEEK_PLAN } from "@/lib/internship/final-project";
import { submitStudy } from "@/lib/internship/study-actions";
import InternAutosaveForm from "@/components/internship/InternAutosaveForm";
import { internDraftStorageKey, readInternDraft, writeInternDraft } from "@/lib/internship/intern-draft-storage";

const tools = [
  ["Campus & clubs", "/intern/campus-growth"],
  ["Guru sharing", "/intern/community-studio/guru-match"],
  ["Member CRM", "/intern/pack-crm"],
  ["Follow-ups", "/intern/pack-followups"],
  ["Social media", "/intern/social-intelligence"],
  ["Reads & Listens", "/reads"],
  ["Partner proposals", "/intern/growth/partners"],
  ["Market intelligence", "/intern/growth/intelligence"],
  ["Referral tracking", "/intern/growth/referrals"],
  ["Campaign manager", "/intern/growth/campaigns"],
  ["Events & places", "/events"],
  ["Print & digital assets", "/intern/toolkit/brand"],
  ["Campaigns", "/intern/community-studio"],
  ["Results", "/intern/results"],
  ["Academic hours", "/intern/time"],
  ["Final report", "/intern/final-project"],
];
const fields = [
  ["hypothesis", "Why might this happen? Give a testable hypothesis."],
  ["audience", "Campus, local market, audience and service radius"],
  [
    "method",
    "How did you test it? Include comparison, resources, dates and tracking links.",
  ],
  [
    "result",
    "What happened? Include baseline, sample sizes, results and evidence references.",
  ],
  [
    "lesson",
    "What did you learn? Explain limitations and other possible causes.",
  ],
  ["next", "What should the next cohort repeat, revise or stop?"],
];
const costs = [
  "Total campaign cost including staff time ($)",
  "Unique visitors",
  "Visitors contacting a Guru",
  "New paying customers from those contacts",
  "Monthly contribution per customer ($)",
];
const input =
  "mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-2 text-base font-normal text-slate-950";
export default function AppliedGrowth({
  week = 1,
  student = false,
  enabled = false,
  campaigns = [],
  previous = "",
  assignedFocus,
}: {
  week?: number;
  student?: boolean;
  enabled?: boolean;
  campaigns?: { id: string; name: string }[];
  previous?: string;
  assignedFocus?: (typeof lenses)[number];
}) {
  const [index, setIndex] = useState(Math.max(0, Math.min(14, week - 1)));
  const [lens, setLens] = useState(
    lenses.find((l) => previous.includes(l)) || assignedFocus || lenses[0],
  );
  const [numbers, setNumbers] = useState(["", "", "", "", ""]);
  const [project, question, approach] = focusProjects[lenses.indexOf(lens)];
  const [topic, why, how] = rotations[index];
  const metrics = campaignMetrics(
    Number(numbers[0]),
    Number(numbers[1]),
    Number(numbers[2]),
    Number(numbers[3]),
    Number(numbers[4]),
  );
  const complete = numbers.every((x) => x !== "");
  const studyDraftKey = internDraftStorageKey(["applied-growth", String(index + 1), lens]);
  const [studyReady, setStudyReady] = useState(false);

  useEffect(() => {
    const draft = readInternDraft(studyDraftKey);
    void Promise.resolve().then(() => {
      if (draft) {
        const nextNumbers = [0, 1, 2, 3, 4].map((i) => {
          const value = draft["cost" + i];
          return typeof value === "string" ? value : "";
        });
        if (nextNumbers.some(Boolean)) setNumbers(nextNumbers);
      }
      setStudyReady(true);
    });
  }, [studyDraftKey]);

  useEffect(() => {
    if (!studyReady) return;
    writeInternDraft(studyDraftKey, {
      cost0: numbers[0],
      cost1: numbers[1],
      cost2: numbers[2],
      cost3: numbers[3],
      cost4: numbers[4],
    });
  }, [numbers, studyDraftKey, studyReady]);
  const summary =
    complete && metrics
      ? "Contact rate " +
        metrics.conversion +
        " · Acquisition cost " +
        metrics.acquisition +
        " · Simple payback " +
        metrics.payback
      : "";
  return (
    <section
      id="growth-study"
      className="scroll-mt-24 space-y-4 rounded-3xl border border-teal-200 bg-white p-4 text-sm text-slate-900 shadow-sm sm:p-6"
    >
      <header>
        <p className="font-bold uppercase tracking-wider text-teal-800">
          Applied business development · 15 weeks
        </p>
        <h2 className="text-2xl font-black">Sustainable growth research</h2>
        <p>
          Which affordable changes help Pet Parents find and contact available
          local Gurus? Every student studies their campus, its clubs and nearby
          markets. Choose a deeper focus with your supervisor.
        </p>
      </header>
      {assignedFocus && <p className="rounded-xl bg-sky-50 p-3 font-bold text-sky-950">Your starting research concentration · {assignedFocus}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="font-bold">
          Research focus
          <select
            className={input}
            value={lens}
            onChange={(e) => setLens(lenses[e.target.selectedIndex])}
          >
            {lenses.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="font-bold">
          Explore the semester
          <select
            className={input}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
          >
            {rotations.map(([name], i) => (
              <option key={name} value={i}>
                Week {i + 1} · {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div
        className="rounded-2xl bg-sky-50 p-4 text-sky-950"
        aria-live="polite"
      >
        <strong>{project}</strong>
        <p>{question}</p>
        <p>{approach}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-violet-50 p-4 text-violet-950">
          <strong>Why · {topic}</strong>
          <p>{why}</p>
        </div>
        <div className="rounded-2xl bg-teal-50 p-4 text-teal-950">
          <strong>How to investigate</strong>
          <p>{how}</p>
        </div>
      </div>
      <p className="rounded-xl bg-amber-50 p-3 font-bold text-amber-950">
        {CAPSTONE_WEEK_PLAN[index].buildsToward} · Bring one finding and one
        question to the weekly roundtable.
      </p>
      <details>
        <summary className="cursor-pointer py-2 font-bold">
          Shared curriculum and assessment
        </summary>
        <p>
          Plan 50% Social Media Growth and 50% Community Growth across the
          semester. Count activities once. School requirements govern hours and
          evaluation.
        </p>
        <p>
          All four concentrations cover Guru sharing, CRM, campus clubs,
          partnerships, creators and event marketing. Get approval before
          outreach, publishing, spending or attending an event. Keep individual
          records private.
        </p>
        <p>
          Suggested assessment · Research 20%, critical thinking 20%, campaigns
          15%, collaboration 10%, reflection 10%, report 10%, playbook 10%,
          presentation 5%. Include approved samples in a professional portfolio.
          Assess reasoning even when a test yields no contacts.
        </p>
        <ol className="my-3 list-decimal space-y-2 pl-5">
          {rotations.map(([name, q], i) => (
            <li key={name}>
              <button
                type="button"
                className="text-left font-bold text-blue-800 underline"
                onClick={() => {
                  setIndex(i);
                  document.getElementById("growth-study")?.scrollIntoView();
                }}
              >
                {name}
              </button>{" "}
              · {q}
            </li>
          ))}
        </ol>
      </details>
      {student && (
        <details>
          <summary className="cursor-pointer py-2 font-bold">
            Open research tools
          </summary>
          <nav className="grid gap-2 sm:grid-cols-3">
            {tools.map(([label, url]) => (
              <Link
                key={url}
                href={url}
                className="rounded-xl bg-blue-50 p-3 font-bold !text-blue-900"
              >
                {label}
              </Link>
            ))}
          </nav>
        </details>
      )}
      <InternAutosaveForm
        storageKey={studyDraftKey}
        action={submitStudy}
        className="space-y-3"
        saveLabel="Save week draft"
      >
        <input type="hidden" name="week" value={index + 1} />
        <input type="hidden" name="lens" value={lens} />
        <details>
          <summary className="cursor-pointer py-2 font-bold">
            Calculate cost and payback
          </summary>
          <p>
            Optional. Use one attributed audience over the same time window.
            Include fees, materials and labor. Simple payback excludes churn and
            fixed overhead.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {costs.map((c, i) => (
              <label key={c}>
                {c}
                <input
                  className={input}
                  name={"cost" + i}
                  type="number"
                  step={i === 0 || i === 4 ? "0.01" : "1"}
                  min={i === 4 ? undefined : 0}
                  value={numbers[i]}
                  onChange={(e) =>
                    setNumbers(
                      numbers.map((n, j) => (i === j ? e.target.value : n)),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <output className="block py-2 font-bold text-teal-900">
            {summary ||
              (complete
                ? "Check counts. Visitors ≥ contacts ≥ paying customers."
                : "Leave unknown values blank. Only complete calculations are saved.")}
          </output>
        </details>
        {enabled && (
          <details>
            <summary className="cursor-pointer py-2 font-bold">
              Record evidence for supervisor review
            </summary>
            <p>
              Week {index + 1} · {lens}. Use aggregate results only. No personal
              information, private links or sensitive financial records.
            </p>
            <label className="block py-2 font-bold">
              Primary academic pillar
              <select className={input} name="pillar">
                <option>Social Media Growth</option>
                <option>Community Growth</option>
              </select>
            </label>
            <label className="block py-2 font-bold">
              Research area
              <select className={input} name="area">
                {resourceTypes.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            {campaigns.length > 0 && (
              <label className="block py-2 font-bold">
                Related campaign
                <select name="campaign" className={input}>
                  <option value="">Independent study</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block py-2 font-bold">
              Resources used and permissions (optional)
              <textarea
                name="assets"
                maxLength={1000}
                className={input}
                placeholder="Club, service, creator category, booth, quantities, QR source or campaign assets"
              />
            </label>
            {fields.map(([key, label]) => (
              <label key={key} className="block py-2 font-bold">
                {label}
                <textarea
                  className={input}
                  required
                  maxLength={1600}
                  name={key}
                />
              </label>
            ))}
            <button
              disabled={complete && !metrics}
              className="rounded-xl bg-teal-800 px-4 py-3 font-bold !text-white disabled:opacity-50"
            >
              Submit week {index + 1} evidence
            </button>
          </details>
        )}
      </InternAutosaveForm>
    </section>
  );
}
