import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { InternshipIntern } from "@/lib/internship/types";
import { namedInternDashboardPath, resolveNamedDashboardStudent, schoolSlugFromDashboardSegment, type NamedDashboardIntern } from "@/lib/internship/named-dashboard";

/** A minimal roster, loaded only server-side. Do not send the roster or other students' names to the client. */
async function schoolRoster(universityId: string): Promise<NamedDashboardIntern[] | null> {
  const roster: NamedDashboardIntern[] = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabaseAdmin.from("internship_interns")
      .select("id,full_name,preferred_name").eq("university_id", universityId)
      .order("id").range(offset, offset + size - 1);
    if (error || !data) return null;
    roster.push(...data.map(row => ({ id: String(row.id), fullName: String(row.full_name || ""), preferredName: String(row.preferred_name || "") })));
    if (data.length < size) return roster;
  }
}

/** Call only after account/preview authorization for the selected intern. */
export async function canonicalInternDashboardPath(intern: InternshipIntern) {
  const { data, error } = await supabaseAdmin.from("internship_universities").select("slug").eq("id", intern.universityId).maybeSingle();
  if (error || !data?.slug) return null;
  const roster = await schoolRoster(intern.universityId);
  if (!roster || !roster.some(row => row.id === intern.id)) return null;
  return namedInternDashboardPath(String(data.slug), intern, roster);
}

/** Returns a candidate ID only; caller must enforce the existing portal permission checks. */
export async function findNamedInternDashboardId(school: string, student: string) {
  const slug = schoolSlugFromDashboardSegment(school);
  if (!slug) return null;
  const { data, error } = await supabaseAdmin.from("internship_universities").select("id").eq("slug", slug).maybeSingle();
  if (error || !data?.id) return null;
  const roster = await schoolRoster(String(data.id));
  return roster ? resolveNamedDashboardStudent(student, roster)?.id || null : null;
}
