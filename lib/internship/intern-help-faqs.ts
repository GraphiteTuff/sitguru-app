import { internHelpPath } from "@/lib/internship/intern-growth";

export type InternHelpFaq = {
  id: string;
  question: string;
  answer: string;
  category: string;
  articleSlug: string;
  href: string;
  keywords: string[];
  starterRank: number;
};

export type InternHelpFaqCounts = Record<string, number>;

function faq(
  id: string,
  starterRank: number,
  fields: Omit<InternHelpFaq, "id" | "starterRank" | "href">,
): InternHelpFaq {
  return {
    id,
    starterRank,
    href: internHelpPath(fields.articleSlug),
    ...fields,
  };
}

export const INTERN_HELP_FAQS: InternHelpFaq[] = [
  faq("where-work-happens", 1, {
    question: "Where do I do my internship work?",
    answer:
      "Do the work in the SitGuru Intern Portal. Write, save, and submit assignments, hours, and check-ins here. SitGuru stores the saved files in Microsoft 365. You do not need a Microsoft 365 account to finish your work.",
    category: "Getting started",
    articleSlug: "home",
    keywords: ["portal", "sitguru", "microsoft", "where", "work"],
  }),
  faq("save-without-losing-work", 2, {
    question: "How do I save my work so nothing gets lost?",
    answer:
      "Autosave is on for intern forms. As you type, SitGuru keeps a draft. Tap Save anytime if you want to keep the draft on purpose. Submit only when the work is ready for Ava to review.",
    category: "Getting started",
    articleSlug: "work-tasks",
    keywords: ["save", "autosave", "draft", "lost", "nothing gets lost", "assignment", "save assignment"],
  }),
  faq("where-files-are-stored", 3, {
    question: "Where are my saved files stored?",
    answer:
      "Your work stays in SitGuru. After you save an assignment, SitGuru also stores a copy in Microsoft 365 under Intern Projects, then your name, then the assignment. Open My Assignments in SitGuru to keep working.",
    category: "Assignments",
    articleSlug: "work-tasks",
    keywords: ["microsoft 365", "sharepoint", "files", "stored", "folder"],
  }),
  faq("weekly-check-in", 4, {
    question: "How do I send my weekly check-in?",
    answer:
      "Open My Check-Ins. Pick the report chapter this week helped, then write what you added, tested, or learned. Tap Save to keep a draft. Tap Send when the week is ready for Ava.",
    category: "Weekly work",
    articleSlug: "weekly-checkin",
    keywords: ["check-in", "weekly", "report", "send"],
  }),
  faq("log-hours", 5, {
    question: "How do I log my hours?",
    answer:
      "Open My Hours. Enter the hours for this week, add a short note if you need one, then tap Save. Your school still counts credit hours. SitGuru keeps the internship record.",
    category: "Hours",
    articleSlug: "report-hours",
    keywords: ["hours", "time", "log", "credits"],
  }),
  faq("message-ava", 6, {
    question: "How do I message Ava?",
    answer:
      "Open Messages and write to Ava there. You can also use Ask Ava on Home. Save a question draft if you are not ready to send it yet.",
    category: "Messages",
    articleSlug: "home",
    keywords: ["ava", "message", "ask", "manager", "feedback"],
  }),
  faq("open-assignment", 7, {
    question: "How do I open an assignment Ava gave me?",
    answer:
      "Open My Assignments. Tap the assignment title, read the instructions, then write your notes and links. Tap Save while you work. Tap Submit when it is ready for review.",
    category: "Assignments",
    articleSlug: "work-tasks",
    keywords: ["assignment", "task", "ava", "submit"],
  }),
  faq("after-submit", 8, {
    question: "What happens after I submit work?",
    answer:
      "Ava reviews it and can send feedback or ask for a revision. Watch Messages and the assignment page. You can keep a draft of the next version with Save.",
    category: "Assignments",
    articleSlug: "work-tasks",
    keywords: ["submit", "review", "feedback", "revision"],
  }),
  faq("start-onboarding", 9, {
    question: "How do I start onboarding?",
    answer:
      "Finish the onboarding steps in the Intern Portal before the rest of the desk unlocks. Open the Onboarding help article if a step is unclear, and download the first-week deck from Success Center.",
    category: "Getting started",
    articleSlug: "onboarding",
    keywords: ["onboarding", "first week", "start", "unlock"],
  }),
  faq("use-home", 10, {
    question: "What should I do on Home each week?",
    answer:
      "Home shows this week’s focus, open work, hours, and messages. Start there, then open the left menu for assignments, hours, check-ins, or Success Center.",
    category: "Getting started",
    articleSlug: "home",
    keywords: ["home", "week", "dashboard", "start"],
  }),
  faq("growth-report", 11, {
    question: "What is the Business Growth Report?",
    answer:
      "It is the semester story of your internship. Weekly check-ins, accepted assignments, and checked numbers build the report. You do not write the whole report in one sitting.",
    category: "Report",
    articleSlug: "business-growth-report",
    keywords: ["report", "business growth", "semester"],
  }),
  faq("tracking-link", 12, {
    question: "How do I use a tracking link?",
    answer:
      "Create or copy the tracking link from the intern toolkit, then use that same link when you share a post or event. The Metrics help article explains how SitGuru checks the result.",
    category: "Growth",
    articleSlug: "toolkit-tracking",
    keywords: ["tracking", "link", "metrics", "campaign"],
  }),
  faq("social-review", 13, {
    question: "Can I post on social media without a review?",
    answer:
      "No. Intern posts stay in SitGuru until SitGuru reviews them. Follow the intern-safe rules, save your draft, and wait for approval before anything goes live.",
    category: "Content",
    articleSlug: "intern-safe-rules",
    keywords: ["social", "post", "review", "instagram", "safe"],
  }),
  faq("download-guide", 14, {
    question: "Where is the student user guide?",
    answer:
      "Open Success Center and download the student user guide as PDF or Word. The Onboarding and Inprocessing deck is there too if your school wants a SitGuru copy.",
    category: "Getting started",
    articleSlug: "student-guide",
    keywords: ["guide", "pdf", "word", "download", "student"],
  }),
  faq("stuck", 15, {
    question: "What should I do if I get stuck?",
    answer:
      "Search Success Center first. If the answer is not there, message Ava or email intern@sitguru.com. Save your draft before you leave the page.",
    category: "Getting started",
    articleSlug: "student-guide",
    keywords: ["stuck", "help", "email", "question"],
  }),
  faq("pack-crm", 16, {
    question: "How do I use Pack Relationship Center?",
    answer:
      "Open Pack Relationship Center from the left menu or More on a phone. Add or update a relationship, then tap Save so the notes stay with that person.",
    category: "Growth",
    articleSlug: "growth-home",
    keywords: ["pack", "crm", "relationship", "follow-up"],
  }),
  faq("autosave-status", 17, {
    question: "What does Autosave is on mean?",
    answer:
      "It means SitGuru is keeping your typing as you go. Saved means the draft is stored. Saved on this device means the phone or computer kept a copy if the network was slow. Tap Save if you want to be sure.",
    category: "Getting started",
    articleSlug: "work-tasks",
    keywords: ["autosave is on", "saved on this device", "status"],
  }),
  faq("intern-referral-qr", 19, {
    question: "How do I share my intern referral QR and earn growth credit?",
    answer:
      "Open My Referral QR from the left menu or More on a phone. Share your personal QR or invitation link. When someone joins as a Pet Parent, Guru, Ambassador, Creator, or Partner with your code, SitGuru records intern growth credit. SitGuru verifies the signup before that credit is earned.",
    category: "Growth",
    articleSlug: "referrals",
    keywords: ["referral", "qr", "signup", "earn", "credit", "guru", "pet parent", "ambassador", "creator", "partner"],
  }),
  faq("login-help", 18, {
    question: "I cannot sign in. What should I do?",
    answer:
      "Use the intern login page with the email SitGuru assigned. If the portal says the account is not in the internship program, email intern@sitguru.com and do not create a second account.",
    category: "Getting started",
    articleSlug: "login",
    keywords: ["login", "sign in", "password", "account"],
  }),
];

export function internHelpFaqById(id: string) {
  return INTERN_HELP_FAQS.find((item) => item.id === id) || null;
}

export function mergeInternHelpFaqCatalog(
  extras: readonly InternHelpFaq[] = [],
  builtins: readonly InternHelpFaq[] = INTERN_HELP_FAQS,
) {
  const overrides = new Map<string, InternHelpFaq>();
  const added: InternHelpFaq[] = [];
  for (const item of extras) {
    if (builtins.some((builtin) => builtin.id === item.id)) overrides.set(item.id, item);
    else added.push(item);
  }
  return [...builtins.map((item) => overrides.get(item.id) || item), ...added];
}

export function internHelpFaqInCatalog(
  id: string,
  catalog: readonly InternHelpFaq[] = INTERN_HELP_FAQS,
) {
  return catalog.find((item) => item.id === id) || null;
}

export function rankInternHelpFaqs(
  faqs: readonly InternHelpFaq[],
  counts: InternHelpFaqCounts = {},
) {
  return [...faqs].sort((left, right) => {
    const countDiff = (counts[right.id] || 0) - (counts[left.id] || 0);
    if (countDiff) return countDiff;
    return left.starterRank - right.starterRank;
  });
}

export function topInternHelpFaqs(
  counts: InternHelpFaqCounts = {},
  limit = 10,
  catalog: readonly InternHelpFaq[] = INTERN_HELP_FAQS,
) {
  return rankInternHelpFaqs(catalog, counts).slice(0, limit);
}

const SEARCH_STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "my",
  "me",
  "i",
  "do",
  "how",
  "to",
  "so",
  "of",
  "for",
  "and",
  "or",
  "in",
  "on",
  "is",
  "what",
  "where",
  "can",
]);

export function internHelpFaqScore(item: InternHelpFaq, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const parts = q.split(/\s+/).filter((part) => part.length > 1 && !SEARCH_STOP_WORDS.has(part));
  const question = item.question.toLowerCase();
  const keywords = item.keywords.join(" ").toLowerCase();
  const haystack = [question, item.answer, item.category, keywords].join(" ").toLowerCase();
  let score = 0;
  if (question.includes(q)) score += 20;
  else if (keywords.includes(q)) score += 8;
  for (const part of parts) {
    if (question.includes(part)) score += 6;
    else if (keywords.includes(part)) score += 4;
    else if (haystack.includes(part)) score += 1;
  }
  return score;
}

export function searchInternHelpFaqs(
  query: string,
  counts: InternHelpFaqCounts = {},
  catalog: readonly InternHelpFaq[] = INTERN_HELP_FAQS,
) {
  const q = query.trim().toLowerCase();
  if (!q) return rankInternHelpFaqs(catalog, counts);
  return catalog.map((item) => ({
    item,
    score: internHelpFaqScore(item, q),
  }))
    .filter((entry) => entry.score >= 4)
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      const countDiff = (counts[right.item.id] || 0) - (counts[left.item.id] || 0);
      if (countDiff) return countDiff;
      return left.item.starterRank - right.item.starterRank;
    })
    .map((entry) => entry.item);
}

export function bestInternHelpFaqMatch(
  query: string,
  counts: InternHelpFaqCounts = {},
  catalog: readonly InternHelpFaq[] = INTERN_HELP_FAQS,
) {
  return searchInternHelpFaqs(query, counts, catalog)[0] || null;
}

export function mergeInternHelpFaqCounts(
  primary: InternHelpFaqCounts,
  extra: InternHelpFaqCounts,
) {
  const merged: InternHelpFaqCounts = { ...primary };
  for (const [id, count] of Object.entries(extra)) {
    merged[id] = Math.max(merged[id] || 0, count || 0);
  }
  return merged;
}
