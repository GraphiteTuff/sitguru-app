import { lenses } from "./applied-growth";

export const expansionTargets = [
  { semester: "Spring 2027", minimum: 4, maximum: 4, objective: "Discover · establish a baseline and the first playbook" },
  { semester: "Summer 2027", minimum: 10, maximum: 12, objective: "Validate · retest the findings in more local markets" },
  { semester: "Fall 2027", minimum: 20, maximum: 20, objective: "Optimize · compare campuses and communities" },
  { semester: "Spring 2028", minimum: 30, maximum: 30, objective: "Replicate · compare regional results" },
  { semester: "Fall 2028", minimum: 50, maximum: 50, objective: "Scale · refine the national model" },
] as const;

export const plannedPillars = [
  {label: "Social Media Growth", topics: [
    ["Guru sharing and local promotion",10], ["Pet Parent campaigns",10], ["Creators and Reads & Listens",10],
    ["Campus and event digital marketing",5], ["Content and branding",5], ["Audience and competitor research",5], ["Campaign analytics and costs",5],
  ] as const},
  {label: "Community Growth", topics:[
    ["Personalized CRM",10], ["Campus and student clubs",10], ["Pet care and local partners",10],
    ["Consumer and local market research",5], ["Vendor booths and physical marketing",5], ["Product effectiveness",5], ["Sustainability and analysis",5],
  ] as const},
];

export const capstoneOutputs = [
  ["Business Growth Report","Baseline, methods, verified evidence, costs, results and recommendations"],
  ["Market Growth Playbook","Repeatable methods, failed experiments, limitations and next-cohort testing plan"],
  ["Professional Portfolio","Permissioned, sanitized examples of individual work"],
  ["Final Presentation","Defend your findings, explain the why and how, and recommend the next investment"],
] as const;

export function readResearchFocus(snapshot: Record<string, unknown> | undefined) {
  return lenses.find(lens => lens === snapshot?.growthResearchFocus);
}

export const playbookChapters = [
  "Startup Business Strategy","Competitive Intelligence","Product & Service Effectiveness",
  "Pet Parent Acquisition & Activation","Guru Development & Sharing","Personalized CRM",
  "Campus Growth & Student Organizations","Pet Care & Business Partnerships","Content Creator Development",
  "Reads & Listens Growth Strategy","Social Media & Digital Marketing","Vendor Booths & Physical Marketing",
  "Promotional Resources & Merchandise","Customer Retention","Marketing Costs & ROI",
  "Business Sustainability & Profitability","Lessons Learned & Future Recommendations",
] as const;
export const recommendationStates=["Proposed","Testing","Adopted","Revised","Retired"] as const;

export function parsePlaybookFinding(value:string) {
  const fields=value.split(" • ");
  if(fields[0]==="Playbook" && fields.length>=6 && /^\d{4}-\d{2}-\d{2}$/.test(fields[1]) && playbookChapters.some(c=>c===fields[3]) && recommendationStates.some(c=>c===fields[4])) {
    return {date:fields[1],semester:fields[2],chapter:fields[3],status:fields[4],summary:fields.slice(5).join(" • ")};
  }
  return {date:fields[0]==="Playbook"?fields[1]||"":"",semester:"Prior findings",chapter:playbookChapters[16],status:"Proposed",summary:fields[0]==="Playbook"?fields.slice(2).join(" • "):value.replace(/^Reviewed • /,"")};
}
