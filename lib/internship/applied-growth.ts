// One primary pillar per activity. Costs are per experiment, not per student.
export const rotations = [
  [
    "Ecosystem audit",
    "Where does discovery break down?",
    "Walk a Pet Parent and Guru journey through PawReport Live, PawPerks, Scout, Rogue, Delilah, the Success Center and Ambassadors. Map each service to a customer need and a measurable action.",
  ],
  [
    "Baseline and economics",
    "Is zero contact a reporting issue?",
    "Refresh the counts. Check search, geographic coverage, availability, profile views, messaging and attribution with a supervisor. Distinguish missing events from zero.",
  ],
  [
    "Competition",
    "Why would a family switch?",
    "Compare a local sitter, Rover, Wag and SitGuru on trust, cost, independence and the steps to make contact. Cite dated evidence.",
  ],
  [
    "Customer behavior",
    "What prevents a first conversation?",
    "Use voluntary interviews and anonymized feedback. Separate timing, trust, location, service mismatch and usability.",
  ],
  [
    "Service value",
    "Which features advance the marketplace?",
    "Compare Partner Network, Events & Places, Community Spotlight and Reads & Listens referrals. Evaluate adoption, return visits and cost. Recommend keep, improve or pause.",
  ],
  [
    "Guru sharing",
    "Does a local story outperform a general ad?",
    "Compare permissioned Guru cards and brand posts with similar audiences, service radii and time windows. Tag links separately.",
  ],
  [
    "Personalized CRM",
    "What help do members want?",
    "Check consent and prior outreach. Test a supervised onboarding or matching approach. Record barriers, response themes and next follow-up.",
  ],
  [
    "Midterm review",
    "What changed since baseline?",
    "Bring evidence to the team roundtable. Explain alternative causes, request feedback and revise your hypothesis.",
  ],
  [
    "Campus growth",
    "Where do student and local needs intersect?",
    "Map your campus and nearby ZIP codes. Compare pre-vet, service dog and business clubs, faculty and local demand. Propose a permitted QR campaign.",
  ],
  [
    "Local partnerships",
    "Who benefits from a referral?",
    "Compare trainers, veterinarians, groomers, shelters and pet-friendly housing. Set out mutual value, terms, permission and tracking.",
  ],
  [
    "Creator cross-promotion",
    "Which audiences reach local pet owners?",
    "Check the shared directory before approaching authors, podcasters, publishers, bloggers, educators or video creators. Compare featured content with reciprocal links and measure contacts.",
  ],
  [
    "Event marketing",
    "Is a booth worth repeating?",
    "Compare a 10 × 10 tent with campus tabling and digital promotion. Inventory merchandise, print and digital assets. Separate QR sources and include fees, travel and supervision.",
  ],
  [
    "Sustainable growth",
    "Can the approach pay for itself?",
    "Compare acquisition cost, retention and contribution after variable costs. Include staff time, churn and overhead in recommendations. Identify what remains unknown.",
  ],
  [
    "Playbook handoff",
    "Could another campus reproduce it?",
    "Document audience, method, evidence, costs, limits and what failed. Identify the next experiment and draft a sanitized portfolio case study.",
  ],
  [
    "Final presentation",
    "What should management fund next?",
    "Defend the Business Growth Report, submit the playbook and approved portfolio, and present one decision, its evidence and a next-semester validation plan.",
  ],
] as const;

export const lenses = [
  "Campus and local markets",
  "Integrated marketing and Guru sharing",
  "Customer behavior and CRM",
  "Creator and pet care partnerships",
] as const;

export function campaignMetrics(
  cost: number,
  visits: number,
  contacts: number,
  customers: number,
  contribution: number,
) {
  if (
    ![cost, visits, contacts, customers, contribution].every(Number.isFinite) ||
    cost < 0 ||
    ![visits, contacts, customers].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    customers > contacts ||
    contacts > visits
  )
    return null;
  return {
    conversion: visits
      ? ((100 * contacts) / visits).toFixed(1) + "%"
      : "Unknown",
    acquisition: customers
      ? "$" + (cost / customers).toFixed(2)
      : "No customers",
    payback:
      customers && contribution > 0
        ? (cost / customers / contribution).toFixed(1) + " months"
        : "Unestablished",
  };
}

export const focusProjects = [
  [
    "Campus Growth Playbook",
    "How could a second campus reproduce your results?",
    "Map local supply and demand, propose a student organization collaboration and compare a campus QR campaign with a community channel.",
  ],
  [
    "Integrated Marketing Playbook",
    "Which mix of digital and physical promotion is affordable?",
    "Compare local Guru sharing with printed materials. Record distribution, cost, attributed inquiries and failed attempts.",
  ],
  [
    "CRM and Customer Engagement Playbook",
    "Why do registered Pet Parents hesitate to contact Gurus?",
    "Test search and messaging, compare neighborhoods with active service coverage and gather voluntary feedback on barriers.",
  ],
  [
    "Creator and Partnership Playbook",
    "Which reciprocal relationships lead to relevant visits?",
    "Compare pet care partners with podcasters, authors and other creators. Document terms, permissions, attribution and outcomes.",
  ],
] as const;

export const resourceTypes = [
  "Marketplace research",
  "Guru promotion",
  "Campus or student club",
  "Pet care partner",
  "Creator or publisher",
  "Vendor booth and merchandise",
  "Member CRM",
  "Supporting service",
] as const;
