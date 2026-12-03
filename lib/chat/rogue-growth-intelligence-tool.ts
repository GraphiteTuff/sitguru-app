import "server-only";
import { tool } from "ai";
import { z } from "zod";
import { canUseGrowthPortal } from "@/lib/admin/growth/access";
import type { AdminIdentity } from "@/lib/admin/access";
import { loadGrowthCharts } from "@/lib/growth-center-v2/load-growth-charts";
import { loadRegistrationIntelligence } from "@/lib/growth-center-v2/load-registration-intelligence";
import { buildGrowthAdvisorContext } from "@/lib/growth-center-v2/growth-advisor-context";

export function buildRogueGrowthIntelligenceTool(actor:AdminIdentity){
  return tool({
    description:"Fetch the authoritative SitGuru Growth Intelligence membership totals, verified role enrollments for a date period, active partners, geographic market activity, acquisition coverage and outreach opportunities. This is aggregate-only and read-only. Use before answering registration, membership, market or outreach questions.",
    parameters:z.object({period:z.enum(["week","last_week","today","last_7","last_30","last_90","all","lwtd","lmtd","lytd"]).describe("The requested reporting window; all means all available eligible history; lwtd, lmtd and lytd compare current week/month/year to date against the matching prior calendar period.")}),
    execute:async ({period})=>{
      if(!canUseGrowthPortal(actor))return {error:"Growth Intelligence access required."};
      try{const snapshot=await loadRegistrationIntelligence(period);const charts=await loadGrowthCharts(actor,snapshot.window).catch(()=>null);return buildGrowthAdvisorContext(snapshot,charts);}
      catch{return {error:"Growth Intelligence is unavailable. Do not interpret as zero."};}
    },
  });
}
