import { supabaseAdmin } from "@/lib/supabase/admin";
import { INTERNSHIP_CONFIDENTIAL_BUCKET } from "./onboarding";

export async function applicationFiles() {
  const {data,error}=await supabaseAdmin.storage.from(INTERNSHIP_CONFIDENTIAL_BUCKET).list("applications",{limit:1000});
  if(error) return [];
  return (data || []).map(item=>item.name);
}
