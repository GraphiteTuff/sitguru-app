import LivingGrowthPlaybook from "./LivingGrowthPlaybook";
import {playbookChapters,recommendationStates,parsePlaybookFinding} from "@/lib/internship/growth-program-plan";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { reviewStudy } from "@/lib/internship/study-actions";

export async function StudyReview({
  students,
}: {
  students: { id: string; fullName: string }[];
}) {
  if (!students.length) return null;
  const { data, error } = await supabaseAdmin
    .from("internship_experiments")
    .select(
      "id,intern_id,hypothesis,action,result,lesson,next_step,included_in_final,verified_result",
    )
    .in(
      "intern_id",
      students.map((s) => s.id),
    )
    .like("action", "Applied growth · Week %")
    .order("created_at", { ascending: false });
  if (error)
    return <p role="alert">Research submissions could not be loaded.</p>;
  return (
    <section className="space-y-3 rounded-3xl bg-blue-50 p-5 text-slate-950">
      <h2 className="text-xl font-black">
        Research review · {data.filter((row) => !row.included_in_final).length}{" "}
        pending
      </h2>
      {students.map((s) => {
        const rows = data.filter((r) => r.intern_id === s.id);
        return (
          <details key={s.id} className="rounded-xl bg-white p-4">
            <summary className="cursor-pointer font-bold">
              {s.fullName} · {rows.length} studies ·{" "}
              {rows.filter((r) => r.included_in_final).length} approved
            </summary>
            {rows.map((r) => (
              <article
                key={r.id}
                className="space-y-2 break-words border-t py-4"
              >
                <h3 className="font-bold">{r.hypothesis}</h3>
                <p>{r.action}</p>
                <p className="whitespace-pre-wrap">{r.result}</p>
                <p>Learning · {r.lesson}</p>
                <p>Next test · {r.next_step}</p>
                <p className="font-bold text-teal-800">
                  {r.verified_result || "Awaiting evidence review"}
                </p>
                <form action={reviewStudy} className="grid gap-3">
                  <input type="hidden" name="student" value={s.id} />
                  <input type="hidden" name="study" value={r.id} />
                  <label>
                    Verified finding, limitations and handoff
                    <textarea
                      name="summary"
                      required
                      maxLength={1600}
                      className="mt-1 block w-full rounded-xl border p-3"
                      defaultValue={parsePlaybookFinding(String(r.verified_result||"")).summary}
                    />
                  </label>
                  <label>
                    <input type="checkbox" name="publish" defaultChecked={String(r.verified_result||"").startsWith("Playbook • ")} /> I removed personal
                    and private information. Share only my summary with current
                    and future interns.
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label>Playbook chapter<select name="chapter" className="mt-1 block min-h-11 w-full rounded-xl border p-2" defaultValue={parsePlaybookFinding(String(r.verified_result||"")).chapter}>{playbookChapters.map(c=><option key={c}>{c}</option>)}</select></label>
                    <label>Recommendation status<select name="recommendation" className="mt-1 block min-h-11 w-full rounded-xl border p-2" defaultValue={parsePlaybookFinding(String(r.verified_result||"")).status}>{recommendationStates.map(c=><option key={c}>{c}</option>)}</select></label>
                  </div>
                  <p className="text-xs">Include the research question, method, aggregate results, cost, limitations, recommendation and next validation step. Update status and results as management acts on recommendations.</p>
                  <button
                    name="decision"
                    value="approve"
                    className="rounded-xl bg-teal-800 p-3 font-bold !text-white"
                  >
                    Approve for report
                  </button>
                  {r.included_in_final && (
                    <button
                      formNoValidate
                      name="decision"
                      value="withdraw"
                      className="p-3 font-bold text-rose-800"
                    >
                      Withdraw from report and shared playbook
                    </button>
                  )}
                </form>
              </article>
            ))}
          </details>
        );
      })}
    </section>
  );
}

export async function SharedFindings() {
  const { data, error } = await supabaseAdmin
    .from("internship_experiments")
    .select("id,verified_result")
    .eq("included_in_final", true)
    .like("action", "Applied growth · Week %")
    .like("verified_result", "Playbook • %")
    .order("created_at", { ascending: false });
  if(error) return <p role="alert">Unable to load shared findings.</p>;
  return <LivingGrowthPlaybook findings={data.map(r=>({id:String(r.id),verified_result:String(r.verified_result)}))}/>;
}
