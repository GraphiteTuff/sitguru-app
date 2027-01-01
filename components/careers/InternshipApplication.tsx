"use client";

import { useState, type FormEvent } from "react";
import {
  INTERNSHIP_SEMESTERS,
  INTERNSHIP_FOCUS_AREAS,
  INTERNSHIP_ACADEMIC_PATHS,
  LOCAL_PROMOTION_OPTIONS,
  prepareInternshipApplication,
} from "@/lib/careers/internship-application";

const control = "mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-950 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-200";
const label = "block text-sm font-bold text-slate-800";

export function InternshipApplication() {
  const [semester, setSemester] = useState("");
  const [draft, setDraft] = useState<ReturnType<typeof prepareInternshipApplication>>(null);
  const [error, setError] = useState("");
  const future = semester === "Summer 2027" || semester === "Fall 2027";

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = prepareInternshipApplication(new FormData(event.currentTarget));
    if (!next) {
      setError("Please complete the required fields and select your semester.");
      return;
    }
    setError("");
    setDraft(next);
  }

  return (
    <section id="internship-application" aria-labelledby="internship-application-heading" className="scroll-mt-28 rounded-[28px] border border-violet-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
      <h2 id="internship-application-heading" className="text-3xl font-black text-violet-950">Internship application</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">Choose your preferred semester and tell us about your academic goals. Prepare your application here, then send it to our internship team from your email app. Required fields are marked with an asterisk.</p>
      <form method="post" onSubmit={prepare} onChange={() => { if (draft) setDraft(null); }} className="mt-6 grid gap-4">
        <label className={label}>Preferred semester <span aria-hidden="true">*</span>
          <select name="semester" required value={semester} onChange={(event) => setSemester(event.target.value)} className={control}>
            <option value="">Select your semester</option>
            {INTERNSHIP_SEMESTERS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        {semester === "Spring 2027" ? (
          <p className="rounded-xl bg-violet-50 p-3 text-sm font-semibold text-violet-950">Spring 2027 is unpaid, for academic credit only and fully remote. Your college or university must approve the placement.</p>
        ) : future ? (
          <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-950">Campus growth and capstone opportunities are planned for this cohort. Placement availability and terms will be confirmed; academic credit requires school approval.</p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Full name <span aria-hidden="true">*</span><input name="name" required autoComplete="name" maxLength={100} className={control} /></label>
          <label className={label}>Email address <span aria-hidden="true">*</span><input name="email" type="email" required autoComplete="email" maxLength={150} className={control} /></label>
          <label className={label}>College or university <span aria-hidden="true">*</span><input name="college" required maxLength={120} className={control} /></label>
          <label className={label}>Major or field of study <span aria-hidden="true">*</span><input name="major" required maxLength={100} className={control} /></label>
        </div>
        <label className={label}>Academic pathway <span aria-hidden="true">*</span>
          <select name="pathway" required className={control} defaultValue="">
            <option value="">Select your academic pathway</option>
            {INTERNSHIP_ACADEMIC_PATHS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <fieldset className="rounded-2xl border border-violet-200 bg-violet-50 p-4">
          <legend className="px-1 text-sm font-extrabold text-violet-950">Areas of interest (optional)</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {INTERNSHIP_FOCUS_AREAS.filter((area) => future || area === "Social Media & Digital Marketing" || area === "Community Growth").map((area) => (
              <label key={area} className="flex min-h-11 items-center gap-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-900">
                <input type="checkbox" name="focus" value={area} className="h-5 w-5 shrink-0 accent-violet-700" />{area}
              </label>
            ))}
          </div>
        </fieldset>
        {future ? (
          <label className={label}>Optional local or campus promotion
            <select name="local" className={control} defaultValue="">
              <option value="">Select your preference</option>
              {LOCAL_PROMOTION_OPTIONS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        ) : null}
        <label className={label}>Course, credit or project requirements (optional)
          <textarea name="requirements" rows={3} maxLength={300} className={control} placeholder="For example, senior capstone, required hours or final presentation." />
        </label>
        <label className={label}>Learning goals (optional)
          <textarea name="goals" rows={3} maxLength={300} className={control} placeholder="What would you like to learn or research?" />
        </label>
        <p className="text-sm leading-6 text-slate-600">Your details stay on this page until you open your email app. Do not include sensitive personal information. You may attach your résumé or relevant work samples when sending your email.</p>
        {error ? <p role="alert" className="text-sm font-bold text-red-700">{error}</p> : null}
        <button type="submit" className="min-h-12 rounded-xl bg-violet-700 px-5 py-3 font-extrabold !text-white hover:bg-violet-800">Prepare application email</button>
      </form>
      {draft ? (
        <div className="mt-4 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p role="status" className="font-bold text-emerald-950">Your draft is ready. It has not been sent.</p>
          <a href={draft.href} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-800 px-4 py-3 text-center font-extrabold !text-white hover:bg-emerald-900">Open email to send application</a>
          <label className={label}>No email app? Copy this draft into an email to intern@sitguru.com.
            <textarea readOnly rows={7} value={`Subject: ${draft.subject}\n\n${draft.body}`} className={control} />
          </label>
        </div>
      ) : null}
    </section>
  );
}
