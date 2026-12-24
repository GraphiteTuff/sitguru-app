import {readResearchFocus} from "@/lib/internship/growth-program-plan";
import { studyOpen } from "@/lib/internship/study-access";
import AppliedGrowth from "@/components/internship/AppliedGrowth";
import { SharedFindings } from "@/components/internship/StudyReview";
import { internDocumentationModeEnabled } from "@/lib/internship/documentation-mode";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import InternshipFinalProjectBoard from "@/components/internship/InternshipFinalProjectBoard";
import { loadInternSectionWorkspace } from "@/lib/internship/intern-section-data";

export const dynamic = "force-dynamic";

export default async function InternFinalProjectPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const data = await loadInternSectionWorkspace(searchParams);
  if (!data)
    return (
      <p className="rounded-2xl bg-white p-5">
        The final project requires a linked intern account.
      </p>
    );

  const { intern, experiments } = data.workspace;
  const studies = experiments.filter((e) =>
    e.action.startsWith("Applied growth · Week "),
  );
  const enabled = !internDocumentationModeEnabled() && studyOpen(intern);
  return (
    <div className="space-y-4">
      <AppliedGrowth
        week={data.hourSummary.weekNumber}
        campaigns={data.workspace.campaigns.map(({ id, name }) => ({
          id,
          name,
        }))}
        previous={studies[0]?.action} assignedFocus={readResearchFocus(intern.academicSnapshot)}
        student
        enabled={enabled && !data.preview}
      />
      {!enabled && (
        <p>
          Browse the plan now. Submission is available during active internship
          dates after SitGuru and school approval.
        </p>
      )}
      <section
        id="research-history"
        className="scroll-mt-24 rounded-2xl bg-sky-50 p-5 text-slate-950"
      >
        <h2 className="text-lg font-black">
          My research · {studies.filter((e) => e.includedInFinal).length} of{" "}
          {studies.length} approved for my report
        </h2>
        {studies.map((e) => (
          <details className="break-words py-2" key={e.id}>
            <summary className="cursor-pointer font-bold">
              {e.includedInFinal ? "Approved" : "Awaiting review"} ·{" "}
              {e.hypothesis}
            </summary>
            <p>{e.action}</p>
            <p>{e.result}</p>
            <p>{e.lesson}</p>
            <p>Next · {e.nextStep}</p>
            <p>{e.verifiedResult}</p>
          </details>
        ))}
      </section>
      {!internDocumentationModeEnabled() && <SharedFindings />}
      <InternshipFinalProjectBoard
        data={data.workspace}
        weekNumber={data.hourSummary.weekNumber}
        mode="intern"
        preview={data.preview}
      />
    </div>
  );
}
