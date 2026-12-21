import { getAdminIdentity } from "@/lib/admin/access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { INTERNSHIP_CONFIDENTIAL_BUCKET } from "@/lib/internship/onboarding";
import { applicationPath,canReviewFiles } from "@/lib/internship/application-files";
import { canAdministerInternshipOnboarding } from "@/lib/internship/manager-access";

export async function GET(_:Request,{params}:{params:Promise<{id:string;kind:string}>}) {
  const {id,kind}=await params;
  const path=applicationPath(id,kind);
  const actor=await getAdminIdentity();
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"};
  const missing=()=>new Response(null,{status:404,headers});
  if(!actor || !path) return missing();
  const {data:record}=await supabaseAdmin.from("internship_interns").select("manager_user_id").eq("id",id).maybeSingle();
  if(!record) return missing();
  const eligible=canAdministerInternshipOnboarding(actor) ? false :
    (await supabaseAdmin.from("internship_staff_eligibility").select("can_manage_interns").eq("user_id",actor.id).maybeSingle()).data?.can_manage_interns===true;
  if(!canReviewFiles(actor,record.manager_user_id,eligible)) return missing();
  const {data}=await supabaseAdmin.storage.from(INTERNSHIP_CONFIDENTIAL_BUCKET).download(path);
  if(!data) return missing();
  return new Response(data,{headers:{...headers,"Content-Type":kind==="resume"?"application/pdf":"image/png",
    "Content-Disposition":kind==="resume"?'inline; filename="resume.pdf"':'inline',"Content-Security-Policy":"sandbox; default-src 'none'"}});
}
