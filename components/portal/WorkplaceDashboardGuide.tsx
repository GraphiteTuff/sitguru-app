import { BookOpen, ChevronDown } from "lucide-react";
import { workplaceGuideForRole, WORKPLACE_GUIDE_VERSION } from "@/lib/internship/workplace-dashboard-guide";
import type { TeamToolkitRole } from "@/lib/manager/shared-team-toolkit";

const ROLE_STYLES = {
  intern: { label: "Intern", className: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  manager: { label: "Manager", className: "border-blue-200 bg-blue-50 text-blue-900" },
  admin: { label: "Admin", className: "border-violet-200 bg-violet-50 text-violet-900" },
} as const;

const GROUP_STYLES = [
  "border-emerald-200 bg-emerald-50",
  "border-blue-200 bg-blue-50",
  "border-orange-200 bg-orange-50",
  "border-violet-200 bg-violet-50",
  "border-rose-200 bg-rose-50",
  "border-teal-200 bg-teal-50",
  "border-slate-200 bg-slate-50",
] as const;

export default function WorkplaceDashboardGuide({ role }: { role: TeamToolkitRole }) {
  const sections = workplaceGuideForRole(role);

  return (
    <section id="workplace-dashboard-guide" aria-label="Spring 2027 workplace dashboard guide" className="mt-5 min-w-0 scroll-mt-24 rounded-2xl border border-blue-100 bg-white p-3 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-800">
          <BookOpen size={21} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-black text-[#0F2744] sm:text-xl">Workplace Dashboard Guide</h3>
          <p className="mt-1 text-sm font-semibold text-slate-600">{WORKPLACE_GUIDE_VERSION} · Expand a section for practical steps and responsibilities.</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl bg-[#F4F7FB] p-3 text-sm font-medium leading-6 text-[#0F2744]">
        <p><strong>Weekly rhythm:</strong> check assignments and deadlines, complete and document authorized work, record hours and follow-ups, review results, then bring evidence and learning to the weekly check-in.</p>
        <p className="mt-2"><strong>Evidence trail:</strong> assignment → work and hours → measured results → feedback and milestones → portfolio → final project → approved company playbook.</p>
        <p className="mt-2 text-xs text-slate-600">Use the corresponding authorized workspace. Available controls and permissions may vary by role. Never share credentials or publish or contact prospects without approval.</p>
      </div>
      <div className="mt-3 grid gap-2">
        {sections.map((section, index) => (
          <details key={section.title} className={`group min-w-0 rounded-xl border ${GROUP_STYLES[index % GROUP_STYLES.length]}`}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-3 py-3 font-black text-[#0F2744] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
              <span>{section.title}</span>
              <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-3 px-3 pb-3">
              {section.items.map((item) => (
                <article key={item.title} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
                  <h4 className="font-black text-[#0F2744]">{item.title}</h4>
                  <p className="mt-1 text-xs font-medium text-slate-600">{item.purpose}</p>
                  <div className={`mt-3 grid gap-2 ${role === "intern" ? "" : "lg:grid-cols-3"}`}>
                    {item.instructions.map((instruction) => (
                      <div key={instruction.role} className={`min-w-0 rounded-lg border p-3 ${ROLE_STYLES[instruction.role].className}`}>
                        <h5 className="text-xs font-black">{ROLE_STYLES[instruction.role].label}</h5>
                        <p className="mt-1 break-words text-sm leading-6">{instruction.text}</p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
