import { ArrowRight, Mail } from "lucide-react";
import {
  getCareerApplyHref,
  getCareerApplyLabel,
  getCareerMailtoHref,
} from "@/lib/careers/presentation";
import type { CareerJob } from "@/lib/careers/types";

const primaryClass =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-800 px-3 py-3 text-center text-sm font-extrabold !text-white transition hover:bg-indigo-900 sm:min-h-14";
const secondaryClass =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-3 py-3 text-center text-sm font-extrabold text-indigo-900 transition hover:bg-indigo-50 sm:min-h-14";

export function CareerApplyActions({
  job,
  compact = false,
}: {
  job: CareerJob;
  compact?: boolean;
}) {
  const useInternshipForm = job.slug === "social-media-community-growth-intern" && job.category === "internship" && !job.applyUrl;
  const applyHref = useInternshipForm ? "/careers#internship-application" : getCareerApplyHref(job);
  const applyLabel = useInternshipForm ? "Internship application" : getCareerApplyLabel(job);
  const showEmail = Boolean(job.applyUrl && job.applyEmail);

  return (
    <div className={compact && showEmail ? "grid gap-2 sm:grid-cols-2" : "grid gap-2"}>
      <a
        href={applyHref}
        className={primaryClass}
        {...(job.applyUrl
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        <span className="min-w-0 break-words">{applyLabel}</span>
        {job.applyUrl || useInternshipForm ? <ArrowRight className="shrink-0" size={16} /> : <Mail className="shrink-0" size={16} />}
      </a>
      {showEmail ? (
        <a href={getCareerMailtoHref(job)} className={secondaryClass}>
          <span className="min-w-0 break-words">Email {job.applyEmail}</span>
          <Mail className="shrink-0" size={16} />
        </a>
      ) : null}
    </div>
  );
}
