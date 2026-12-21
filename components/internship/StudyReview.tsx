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
                      defaultValue={String(r.verified_result || "").replace(
                        /^(Reviewed • |Playbook • [\d-]+ • )/,
                        "",
                      )}
                    />
                  </label>
                  <label>
                    <input type="checkbox" name="publish" /> I removed personal
                    and private information. Share only my summary with current
                    and future interns.
                  </label>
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
  return (
    <details className="rounded-2xl bg-violet-50 p-5 text-violet-950">
      <summary className="cursor-pointer font-bold">
        Living Growth Playbook · Supervisor handoffs
      </summary>
      {error
        ? "Unable to load shared findings."
        : data.length
          ? data.map((row) => (
              <p
                key={row.id}
                className="break-words border-b border-violet-200 py-3"
              >
                {row.verified_result}
              </p>
            ))
          : "No findings have been shared yet."}
    </details>
  );
}
