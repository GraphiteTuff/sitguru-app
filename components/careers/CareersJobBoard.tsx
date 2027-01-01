"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, GraduationCap, BriefcaseBusiness } from "lucide-react";
import { CareerApplyActions } from "@/components/careers/CareerApplyActions";
import {
  CATEGORY_LABELS,
  TRACK_LABELS,
  jobMetaChips,
  COMPENSATION_LABELS,
  type CareerCategory,
  type CareerJob,
  type CareerTrack,
} from "@/lib/careers/types";

const FILTERS: Array<{ id: "all" | CareerCategory; label: string }> = [
  { id: "all", label: "All openings" },
  { id: "career", label: "Careers" },
  { id: "internship", label: "Internships" },
];

export function CareersJobBoard({ jobs }: { jobs: CareerJob[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | CareerCategory>("all");
  const [track, setTrack] = useState<"all" | CareerTrack>("all");

  const tracks = useMemo(() => {
    const set = new Set(jobs.map((job) => job.track));
    return Array.from(set);
  }, [jobs]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (filter !== "all" && job.category !== filter) return false;
      if (track !== "all" && job.track !== track) return false;
      if (!needle) return true;
      const haystack = [
        job.title,
        job.summary,
        job.location,
        job.compensationNote,
        COMPENSATION_LABELS[job.compensationType],
        CATEGORY_LABELS[job.category],
        TRACK_LABELS[job.track],
        ...job.highlights,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [jobs, query, filter, track]);

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-emerald-700"
          />
          <input
            aria-label="Search careers and internships"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search careers and internships"
            className="min-h-12 w-full rounded-2xl border border-emerald-100 bg-white py-3 pl-11 pr-4 text-sm font-semibold tracking-normal text-slate-950 shadow-sm outline-none ring-emerald-200 placeholder:text-slate-400 focus:ring-4"
          />
        </label>
        {tracks.length > 1 ? (
          <select
            aria-label="Filter by career track"
            value={track}
            onChange={(event) =>
              setTrack(event.target.value as "all" | CareerTrack)
            }
            className="min-h-12 rounded-2xl border border-emerald-100 bg-white px-4 text-sm font-extrabold text-emerald-900"
          >
            <option value="all">All tracks</option>
            {tracks.map((value) => (
              <option key={value} value={value}>
                {TRACK_LABELS[value]}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`min-h-11 rounded-full px-4 py-2 text-sm font-extrabold transition ${
                active
                  ? "bg-[#37306f] !text-white"
                  : "border border-indigo-200 bg-white text-indigo-900 hover:bg-indigo-50"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <p aria-live="polite" className="mt-4 text-sm font-semibold text-slate-600">{visible.length} {visible.length === 1 ? "opening" : "openings"}</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {visible.map((job) => (
          <article
            key={job.id}
            className={`flex min-w-0 flex-col rounded-2xl border-t-4 border p-4 shadow-sm sm:p-6 ${job.category === "internship" ? "border-violet-200 border-t-violet-600 bg-violet-50/50" : "border-sky-200 border-t-sky-600 bg-sky-50/50"}`}
          >
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
              {job.category === "internship" ? <GraduationCap className="shrink-0 text-violet-700" size={22} /> : <BriefcaseBusiness className="shrink-0 text-sky-700" size={22} />}
              {TRACK_LABELS[job.track]}
            </div>
            <h3 className="mt-2 text-2xl font-extrabold leading-tight tracking-normal text-slate-950">
              {job.title}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {jobMetaChips(job)
                .filter((chip) => chip !== TRACK_LABELS[job.track] && chip !== (job.compensationNote || COMPENSATION_LABELS[job.compensationType]) && chip !== "Academic credit eligible")
                .map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold tracking-normal text-slate-800"
                  >
                    {chip}
                  </span>
                ))}
            </div>
            <div className={`mt-3 rounded-xl border px-3 py-2 text-sm font-extrabold leading-6 ${job.compensationType === "academic_credit" ? "border-amber-200 bg-amber-50 text-amber-950" : "border-emerald-200 bg-emerald-50 text-emerald-950"}`}>
              {job.compensationType === "academic_credit" ? "Unpaid · Academic credit only" : job.compensationNote || COMPENSATION_LABELS[job.compensationType]}
            </div>
            <p className="mt-3 flex-1 text-sm font-medium leading-6 tracking-normal text-slate-600 sm:text-base sm:leading-7">
              {job.summary}
            </p>
            <div className="mt-5 grid gap-2">
              <Link
                href={`/careers/${job.slug}`}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-800 px-5 text-sm font-extrabold !text-white transition hover:bg-indigo-900"
              >
                View role
                <ArrowRight size={16} />
              </Link>
              <CareerApplyActions job={job} compact />
            </div>
          </article>
        ))}
      </div>

      {!visible.length ? (
        <div className="mt-5 rounded-[28px] border border-dashed border-emerald-200 bg-emerald-50/60 p-6 text-center">
          <p className="text-base font-extrabold tracking-normal text-emerald-950">
            No openings match that search.
          </p>
          <p className="mt-2 text-sm font-medium tracking-normal text-slate-600">
            Try All openings, or apply as a Guru / program participant while we
            add more roles.
          </p>
        </div>
      ) : null}
    </div>
  );
}
