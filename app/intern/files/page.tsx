import Link from "next/link";
import { requireGrowthWorkplace } from "@/lib/admin/growth/workplace";
import { loadInternSectionWorkspace } from "@/lib/internship/intern-section-data";
import { listAssignmentIntegrations } from "@/lib/microsoft/assignment-integrations";
import { expectedInternFolder, internStoredWorkHref, isMicrosoft365StorageUrl } from "@/lib/microsoft/intern-storage";
import { withInternView } from "@/lib/internship/intern-portal-view";
import { taskStatusLabel } from "@/lib/internship/labels";

export const dynamic = "force-dynamic";

export default async function InternFilesPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await requireGrowthWorkplace("intern");
  if (!access.ok) return access.ui;
  const data = await loadInternSectionWorkspace(searchParams);
  if (!data) return <p className="rounded-2xl bg-white p-5">My Files requires a linked intern account.</p>;

  const { intern, tasks } = data.workspace;
  const assignments = tasks.filter((task) => task.internId === intern.id);
  const integrations = await listAssignmentIntegrations(assignments.map((task) => task.id));
  const folders = new Map(integrations
    .filter((item) => item.provider === "sharepoint" && item.externalUrl?.startsWith("https://"))
    .map((item) => [item.assignmentId, item.externalUrl]));
  const href = (path: string) => withInternView(path, data.viewId);

  return (
    <section className="space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-4 sm:p-6">
      <h1 className="text-2xl font-black text-[#183b31]">My Files</h1>
      <p className="text-sm leading-6 text-slate-700">
        Open the assignment in SitGuru to write, save, and submit. SitGuru stores the saved copy in Microsoft 365.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={expectedInternFolder(intern.fullName).url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-indigo-100 px-4 text-sm font-bold text-indigo-950">Saved Microsoft 365 folder</a>
        <Link href={href("/intern/learning")} className="inline-flex min-h-11 items-center rounded-xl bg-teal-100 px-4 text-sm font-bold text-teal-950">Work system guide</Link>
      </div>
      {assignments.length ? (
        <ul className="divide-y divide-slate-100">
          {assignments.map((task) => {
            const folder = folders.get(task.id);
            const saved = isMicrosoft365StorageUrl(task.workUrl)
              ? internStoredWorkHref({
                  internName: intern.fullName,
                  title: task.title,
                  workUrl: task.workUrl,
                  folderUrl: folder,
                })
              : "";
            return (
              <li key={task.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Link
                    href={href(`/intern/assignments/${encodeURIComponent(task.id)}`)}
                    className="flex min-h-12 min-w-0 items-center break-words font-semibold text-[#10583f] hover:underline"
                  >
                    {task.title}
                  </Link>
                  <p className="text-sm text-slate-600">{taskStatusLabel(task.status, task.reviewStage)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={href(`/intern/assignments/${encodeURIComponent(task.id)}`)}
                    className="inline-flex min-h-12 items-center rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white"
                  >
                    Open in SitGuru
                  </Link>
                  {saved ? (
                    <a
                      href={saved}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-12 items-center rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-800"
                    >
                      Saved Microsoft 365 copy
                    </a>
                  ) : (
                    <span className="inline-flex min-h-12 items-center text-sm text-slate-600">
                      Microsoft 365 copy appears after you save in SitGuru
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-slate-600">Assignment work will appear here after your manager assigns it.</p>
      )}
    </section>
  );
}
