/**
 * Pet Events marketing + host FAQs for Delilah (Pet Event Coordinator).
 * Exact-match pattern like Scout/Taco; cheerful Delilah voice in answers.
 */

import {
  buildCommunityEventSignupHref,
  buildCommunityJoinHref,
  type CommunitySignupRole,
} from "@/lib/community/pet-parent-signup";
import {
  buildMarketingFaqSnapshot,
  matchMarketingFaq,
  type MarketingFaqEntry,
} from "@/lib/ai/officer-marketing-faqs";
import {
  buildCompanionGrowthFaqs,
  matchCompanionGrowthSoftIntent,
} from "@/lib/ai/companion-growth-faqs";
import {
  DELILAH_PRODUCT_PART_FAQS,
  matchProductPartFaq,
} from "@/lib/ai/companion-product-parts";
import {
  COMPANION_BENEFITS_RESPONSE,
  COMPANION_BENEFITS_USER_PROMPT,
} from "@/lib/companions/companion-benefits";

export type CommunityEventCompanionContext = {
  slug?: string;
  eventId?: string;
  title?: string;
  city?: string;
  state?: string;
};

/** Guest + planner chips shown in Delilah's chat dock. */
export const COMMUNITY_EVENT_FAQ_CHIPS = [
  { label: "What's on?", question: "What pet events are coming up?" },
  { label: "Near me", question: "What upcoming pet events are near me?" },
  { label: "Host an event", question: "How do Pet Event Planners and Managers publish Partner Events on SitGuru?" },
  { label: "Manage event", question: "How do I edit and manage a Partner Event after it is published?" },
  { label: "Track RSVPs", question: "How do I track Yes Maybe No attendance on my event?" },
  { label: "Attending?", question: "How does Attending Yes Maybe No work?" },
  { label: "Need account?", question: "Do I need a SitGuru account to RSVP?" },
  { label: "Places", question: "How do I find pet-friendly places near me?" },
  { label: "Vet ER", question: "Where is the nearest emergency vet?" },
  { label: "Free events?", question: "Are SitGuru pet events free?" },
  { label: "Partner vs Pet", question: "What is the difference between a Partner Event and a Pet Event?" },
  { label: "Share event", question: "How do I share an event?" },
  { label: "Features", question: "What features does SitGuru offer?" },
  { label: "Follow us", question: "Where can I follow SitGuru on social media?" },
  { label: "Email updates", question: "How do I subscribe for email updates?" },
  { label: "Why join?", question: "Why should I join SitGuru?" },
  { label: "Pet Parent", question: "How do I join as a Pet Parent?" },
  { label: "Pet Guru", question: "How do I join as a Pet Guru?" },
  { label: "Ambassador", question: "How do I join as an Ambassador?" },
] as const;

function cta(role: CommunitySignupRole) {
  if (role === "guru") return "[[cta:community_guru]]";
  if (role === "ambassador") return "[[cta:community_ambassador]]";
  return "[[cta:community_parent]]";
}

/**
 * Canonical Pet Events FAQ copy — cheerful Delilah voice.
 * Prefer verbatim answers on match; keep punchy and scannable.
 */
export const COMMUNITY_EVENTS_MARKETING_FAQS: readonly MarketingFaqEntry[] = [
  {
    question: "What are SitGuru pet events?",
    answer:
      "They're local gatherings for you and your pet! Find one you like and tap **Attending?** to RSVP.",
  },
  {
    question: "What are SitGuru community events?",
    answer:
      "They're local gatherings for you and your pet! Find one you like and tap **Attending?** to RSVP.",
  },
  {
    question: "What pet events are coming up?",
    answer:
      "Tell me your city and state, and I’ll help you find something fun!",
  },
  {
    question: "What's happening near me?",
    answer:
      "Where are you located? I’ll help you find events nearby.",
  },
  {
    question: "How does I'm Going work?",
    answer:
      "Just tap **Yes, Maybe or No** on the event. You can RSVP as a guest!",
  },
  {
    question: "How does Attending Yes Maybe No work?",
    answer:
      "Tap **Yes, Maybe or No**. Your RSVP updates right away, and you can change it anytime.",
  },
  {
    question: "Do I need a SitGuru account to RSVP?",
    answer:
      "Nope! You can RSVP as a guest. Just tap **Yes, Maybe or No**.",
  },
  {
    question: "How do I join as a Pet Parent?",
    answer:
      "Create your free Pet Parent account below. You can return to your event after signup! [[cta:community_parent]]",
  },
  {
    question: "How do I join as a Pet Guru?",
    answer:
      "You can join for free, build your Guru profile and meet local Pet Parents at events. [[cta:community_guru]]",
  },
  {
    question: "How do I join as an Ambassador?",
    answer:
      "I’d love to have you join the pack! Share events and invite people to SitGuru as an Ambassador. [[cta:community_ambassador]]",
  },
  {
    question: "Are pet events pet friendly?",
    answer:
      "Many are! Look for the **Pet Friendly** badge and check the host’s leash, vaccine or other pet rules.",
  },
  {
    question: "Are community events pet friendly?",
    answer:
      "Many are! Look for the **Pet Friendly** badge and check the host’s leash, vaccine or other pet rules.",
  },
  {
    question: "Are SitGuru pet events free?",
    answer:
      "Many are free! Check your event’s listing for ticket prices or registration requirements.",
  },
  {
    question: "Are SitGuru community events free?",
    answer:
      "Many are free! Check your event’s listing for ticket prices or registration requirements.",
  },
  {
    question: "Can I meet local Gurus at events?",
    answer:
      "Absolutely! Events are a fun way to meet local Gurus and other Pet Parents.",
  },
  {
    question: "Who hosts these events?",
    answer:
      "You’ll find events from Partners, rescues, trainers and local pet businesses. Partner listings are reviewed before publishing.",
  },
  {
    question: "How do I find events near me?",
    answer:
      "Tell me your city, or search by city in Pet Events. I’m happy to help!",
  },
  {
    question: "How do I find pet-friendly places near me?",
    answer:
      "Open **Pet-Friendly Places**, then choose Eat, Stay, Play, or Pet Services.",
  },
  {
    question: "Where can I take my dog to eat?",
    answer:
      "Try **Eat & Drink** in Pet-Friendly Places. You’ll find spots marked dog-friendly.",
  },
  {
    question: "Where are pet friendly hotels?",
    answer:
      "You’ll find pet-friendly hotels under **Stay** in Pet-Friendly Places.",
  },
  {
    question: "Where are dog parks near me?",
    answer:
      "Look under **Play** in Pet-Friendly Places. Check the listing to make sure it’s a dog park.",
  },
  {
    question: "Where is the nearest emergency vet?",
    answer:
      "Find emergency vets under **Pet Services**. If your pet needs urgent care, call an emergency vet right away.",
  },
  {
    question: "How do I find a veterinarian near me?",
    answer:
      "Open Pet-Friendly Places and choose **Pet Services** to find vets and pet hospitals near you.",
  },
  {
    question: "What is the SitGuru pet friendliness rating?",
    answer:
      "The paw rating tells you how welcoming a place is for you and your pet, not how good the food is.",
  },
  {
    question: "What's the difference between RSVP and tickets?",
    answer:
      "Your RSVP tells the host you’re coming. If the event requires a ticket or registration, you’ll need that too.",
  },
  {
    question: "Can Gurus RSVP to events?",
    answer:
      "Of course! Your RSVP counts toward Guru attendance, so Pet Parents know you’ll be there.",
  },
  {
    question: "Can Ambassadors RSVP to events?",
    answer:
      "Absolutely! Your RSVP counts toward Ambassador attendance. Come meet the local pack!",
  },
  {
    question: "What happens after I sign up?",
    answer:
      "You’ll return to your event after signup. Then you can RSVP, explore more events and meet local Gurus.",
  },
  {
    question: "Are events on the SitGuru mobile app?",
    answer:
      "Yes! You can browse, RSVP and share events right from the SitGuru mobile app.",
  },
  {
    question: "How do I share an event?",
    answer:
      "Tap **Share from SitGuru** on the listing. You can copy the link, use branded graphics or share to social.",
  },
  {
    question: "What if an event is cancelled?",
    answer:
      "The event listing will update if the host cancels, and guests can be notified. Check your event page before heading out.",
  },

  /* —— Pet Event Planners & Managers —— */
  {
    question:
      "How do Pet Event Planners and Managers publish Partner Events on SitGuru?",
    answer:
      "Create your draft under **Host an event**, then submit it for review. Approved Partner Events get priority.",
  },
  {
    question: "How do I set up a new pet event?",
    answer:
      "Start your draft under **Host an event**. Submit it for review when you’re ready.",
  },
  {
    question: "How do I host an event on SitGuru?",
    answer:
      "I’d love to help! Create your draft under **Host an event**, then submit it for review.",
  },
  {
    question: "How do I edit and manage a Partner Event after it is published?",
    answer:
      "Open **Manage Event** in your Partner Dashboard to edit, share or cancel your event.",
  },
  {
    question: "Where do I edit an event after it is published?",
    answer:
      "Go to Pet Events in your Partner Dashboard and tap **Edit** on your event.",
  },
  {
    question: "How do I track Yes Maybe No attendance on my event?",
    answer:
      "Your event card shows live RSVP counts. Ask an admin if you need the full attendee roster.",
  },
  {
    question: "Can Pet Parents RSVP on event cards?",
    answer:
      "Yes! Pet Parents can tap **Yes, Maybe or No** on your event. You’ll see the counts update live.",
  },
  {
    question: "What is the difference between a Partner Event and a Pet Event?",
    answer:
      "Your Partner Events get priority in the feed. Other Pet Events appear throughout the map.",
  },
  {
    question: "What fields are required to publish a Partner Event?",
    answer:
      "You’ll need a title, start time, short description, photo and location. Then submit it for review.",
  },
  {
    question: "How do I promote or share my Partner Event?",
    answer:
      "Tap **Promote / Share** on your event for branded graphics, a QR code and ready-to-share posts.",
  },
  {
    question: "How do I cancel a Partner Event?",
    answer:
      "Open your event’s menu in Pet Event Manager and tap **Cancel**.",
  },
  {
    question: "Where is the Pet Event Manager?",
    answer:
      "Open Pet Event Manager from your Partner Dashboard, or start with **Host an event**.",
  },
  {
    question: "Do I need Partner access to host events?",
    answer:
      "Yes! Start with **Host an event** to get Partner access and use Pet Event Manager.",
  },
  {
    question: COMPANION_BENEFITS_USER_PROMPT.delilah,
    aliases: [
      "event host benefits",
      "tell me about event host benefits",
      "what are the event host benefits",
    ],
    answer: COMPANION_BENEFITS_RESPONSE.delilah,
  },
  ...buildCompanionGrowthFaqs("delilah"),
] as const;

export function isCommunityCompanionPath(pagePath?: string | null) {
  const path = String(pagePath || "").split("?")[0] || "";
  return (
    path === "/events" ||
    path.startsWith("/events/") ||
    path === "/community" ||
    path.startsWith("/community/")
  );
}

export function parseCommunityEventSlugFromPath(pagePath?: string | null) {
  const path = String(pagePath || "").split("?")[0] || "";
  const match =
    path.match(/^\/events\/([^/]+)$/) ||
    path.match(/^\/community\/events\/([^/]+)$/);
  // Hub/host are not event slugs
  if (match?.[1] === "host") return null;
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export function matchCommunityEventsFaq(question: string) {
  return matchMarketingFaq(COMMUNITY_EVENTS_MARKETING_FAQS, question);
}

/** Soft intents so cheerful Delilah still lands exact host / listing FAQs. */
export function matchDelilahSoftIntent(question: string): MarketingFaqEntry | null {
  const q = question.trim().toLowerCase();
  if (!q) return null;

  const find = (needle: string) =>
    COMMUNITY_EVENTS_MARKETING_FAQS.find((faq) =>
      faq.question.toLowerCase().includes(needle),
    ) || null;

  if (
    /\b(upcoming|coming up|what'?s on|what events|events near|happening)\b/.test(
      q,
    )
  ) {
    return find("what pet events are coming up");
  }
  if (
    /\b(rsvp|attending|yes.?maybe.?no)\b/.test(q) &&
    !/\b(host|manager|planner|my event|track)\b/.test(q)
  ) {
    return (
      find("how does attending yes maybe no work") ||
      find("do i need a sitguru account to rsvp")
    );
  }
  if (
    /\b(dogs? allowed|pets? allowed|pet friendly|bring (my )?dog)\b/.test(q)
  ) {
    return find("are pet events pet friendly");
  }
  if (
    /\b(publish|set up|create|new (partner )?event|host an event|how do i host)\b/.test(
      q,
    )
  ) {
    return find("how do pet event planners and managers publish");
  }
  if (/\b(edit|manage|update).*(event|listing)\b/.test(q) || /\bafter (it is )?published\b/.test(q)) {
    return find("how do i edit and manage");
  }
  if (/\b(track|attendance|rsvp counts?|yes.?maybe.?no)\b/.test(q) && /\b(host|manager|planner|my event)\b/.test(q)) {
    return find("how do i track yes maybe no");
  }
  if (
    /\b(partner event|pet event).*(difference|vs|versus)\b/.test(q) ||
    /\bdifference between a partner\b/.test(q) ||
    (/\bdifference between\b/.test(q) &&
      /\b(partner|pet event)\b/.test(q)) ||
    (/\bpartner event\b/.test(q) && /\bpet event\b/.test(q))
  ) {
    return find("what is the difference between a partner event");
  }
  if (/\b(promote|share|graphics|qr)\b/.test(q) && /\b(event|listing|partner)\b/.test(q)) {
    return /\b(my|host|partner|promote|graphics|qr)\b/.test(q) ? find("how do i promote or share") : find("how do i share an event");
  }
  if (/\bcancel\b/.test(q) && /\bevent\b/.test(q)) {
    return find("how do i cancel a partner event") || find("what if an event is cancelled");
  }
  if (/\bevent manager\b/.test(q) || /\bwhere.*(manage|host)\b/.test(q)) {
    return find("where is the pet event manager");
  }

  return matchCompanionGrowthSoftIntent("delilah", question);
}

/** Only explicit event discovery queries should invoke a live catalog search. */
export function isDelilahEventDiscoveryQuestion(question: string): boolean {
  const q = question.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/[?!.,]+/g, " ").replace(/\s+/g, " ").trim();
  if (!q) return false;
  if (/^(?:how|why|can|could|do|does|is|are|should|will|what is|what are sitguru|what are pet events)\b/.test(q) &&
      !/^(?:can|could|will) you (?:find|show|list|recommend|look up|search)\b/.test(q)) return false;
  if (/\b(?:rsvp|attending|host|hosting|cancel|edit|manage|tickets?|registration|pet-friendly places|dog parks?|vets?|hotels?|restaurants?)\b/.test(q)) return false;
  return /^(?:near me|what's on|what is on|what's happening|what is happening|anything happening|this weekend|more events)$/.test(q) ||
    /\b(?:events?|meetups?|adoption events?)\b/.test(q) &&
      /\b(?:upcoming|coming up|near|nearby|around|in|today|tomorrow|weekend|week|month|find|show|list|recommend|what|more|happening|december|january|february)\b/.test(q);
}

/** FAQ-first, without confusing a question about attending with event discovery. */
export function resolveDelilahInstantFaqAnswer(question: string): string | null {
  if (isDelilahEventDiscoveryQuestion(question)) return null;
  const normalize = (value: string) => value.toLowerCase().replace(/[’‘]/g, "'").replace(/[?!.,'"]+/g, "").replace(/\s+/g, " ").trim();
  const q = normalize(question);
  if (q.length < 5) return null;
  const exact = COMMUNITY_EVENTS_MARKETING_FAQS.find((faq) =>
    [faq.question, ...(faq.aliases || [])].some((phrase) => normalize(phrase) === q),
  );
  if (exact) return exact.answer;

  const find = (needle: string) => COMMUNITY_EVENTS_MARKETING_FAQS.find((faq) =>
    faq.question.toLowerCase().includes(needle),
  )?.answer || null;

  // Common conversational variations: keep the precise, verified FAQ ahead of broader intents.
  if (/\b(?:rsvp|attend|attending|attendance)\b/.test(q) &&
      /\b(?:account|sign ?up|register|login|log in|guest|membership)\b/.test(q)) {
    return find("do i need a sitguru account to rsvp");
  }
  if (/\b(?:rsvp|attending)\b/.test(q) && /\b(?:ticket|tickets|registration|paid|pay)\b/.test(q)) {
    return find("difference between rsvp and tickets");
  }
  if (/\b(?:track|see|view|count|check)\b/.test(q) && /\b(?:rsvps?|attendance|attendees|guest list|attending)\b/.test(q)) {
    return find("how do i track yes maybe no");
  }
  if (/\b(?:free|cost|price|charge|paid|pay|admission|tickets?)\b/.test(q) && /\b(?:events?|attend|entry)\b/.test(q)) {
    return find("are sitguru pet events free");
  }
  if (/\b(?:bring|take|allowed|welcome|pet friendly|pet-friendly)\b/.test(q) && /\b(?:dogs?|cats?|pets?|pup|event)\b/.test(q) && !/\b(?:places|restaurants?|hotels?|parks?)\b/.test(q)) {
    return find("are pet events pet friendly");
  }
  if (/\b(?:partner access|partner account|need to be a partner|must i be a partner)\b/.test(q) && /\b(?:host|events?)\b/.test(q)) {
    return find("do i need partner access");
  }
  if (/\b(?:required|requirements|fields|need to include|what do i need)\b/.test(q) && /\b(?:publish|submit|host|create|event)\b/.test(q)) {
    return find("what fields are required");
  }
  if (/\b(?:cancelled|canceled|called off|event gets cancel)\b/.test(q)) {
    return find("what if an event is cancelled");
  }
  if (/\b(?:change|update|undo|remove)\b/.test(q) && /\b(?:rsvp|attending|response)\b/.test(q)) {
    return find("how does attending yes maybe no work");
  }
  if (/\b(?:find|where|look for)\b/.test(q) && /\b(?:dog parks?|pet friendly places|pet-friendly places|vets?|veterinarians?|hotels?|restaurants?)\b/.test(q)) {
    if (/\b(?:emergency|er)\b/.test(q)) return find("nearest emergency vet");
    if (/\b(?:vets?|veterinarians?)\b/.test(q)) return find("find a veterinarian");
    if (/\bhotels?\b/.test(q)) return find("pet friendly hotels");
    if (/\bparks?\b/.test(q)) return find("dog parks near me");
    if (/\brestaurants?\b/.test(q)) return find("take my dog to eat");
    return find("find pet-friendly places");
  }

  const hit = matchCommunityEventsFaq(question) ||
    matchDelilahSoftIntent(question) ||
    matchProductPartFaq(DELILAH_PRODUCT_PART_FAQS, question);
  return hit?.answer || null;
}

export function buildCommunityEventsFaqSnapshot(
  ctx: CommunityEventCompanionContext = {},
) {
  const signupParent = ctx.slug
    ? buildCommunityEventSignupHref({
        slug: ctx.slug,
        eventId: ctx.eventId,
        role: "pet_parent",
        campaign: "community_event_faq_companion",
      })
    : buildCommunityJoinHref({
        role: "pet_parent",
        campaign: "community_events_faq_companion",
      });

  const signupGuru = ctx.slug
    ? buildCommunityEventSignupHref({
        slug: ctx.slug,
        eventId: ctx.eventId,
        role: "guru",
        campaign: "community_event_faq_companion_guru",
      })
    : buildCommunityJoinHref({
        role: "guru",
        campaign: "community_events_faq_companion_guru",
      });

  const signupAmbassador = ctx.slug
    ? buildCommunityEventSignupHref({
        slug: ctx.slug,
        eventId: ctx.eventId,
        role: "ambassador",
        campaign: "community_event_faq_companion_ambassador",
      })
    : buildCommunityJoinHref({
        role: "ambassador",
        campaign: "community_events_faq_companion_ambassador",
      });

  const eventLine = ctx.title
    ? `\nCURRENT EVENT ON PAGE: "${ctx.title}" (${ctx.slug || "unknown slug"})`
    : ctx.slug
      ? `\nCURRENT EVENT SLUG ON PAGE: ${ctx.slug}`
      : "";

  const base = buildMarketingFaqSnapshot({
    officerLabel: "Delilah — Pet Event Coordinator",
    faqs: COMMUNITY_EVENTS_MARKETING_FAQS,
    signupPath: signupParent,
  });

  return [
    base,
    "",
    "# HOST / PLANNER SCREENS",
    "Host an event: say Host an event. Do not paste a path.",
    "Partner apply: say apply as a Partner. Do not paste a path.",
    "Pet Event Manager: say Pet Event Manager. Do not paste a path.",
    "",
    "# COMMUNITY SIGNUP PATHS (for CTA markers)",
    `Pet Parent signup: ${signupParent}`,
    `Pet Guru signup: ${signupGuru}`,
    `Ambassador signup: ${signupAmbassador}`,
    eventLine,
    "",
    "COMMUNITY CTA MARKERS (use when encouraging signup from events):",
    `- Pet Parent interest → append ${cta("pet_parent")}`,
    `- Guru / sitter / walker interest → append ${cta("guru")}`,
    `- Ambassador / community growth interest → append ${cta("ambassador")}`,
    "- Social / follow pack → append [[cta:social]]",
    "- Email / newsletter / subscribe → append [[cta:email]]",
    "",
    "VOICE: Very happy, outgoing, and cheerful golden Cocker Spaniel energy — punchy (1–2 sentences), encouraging, never invent listing details outside the LIVE EVENTS digest + FAQ.",
  ]
    .filter(Boolean)
    .join("\n")
    .trim();
}

export function buildCommunityDelilahOpeningHint(
  ctx: CommunityEventCompanionContext,
) {
  if (ctx.title) {
    return `Ask me anything about **${ctx.title}** — times, RSVPs, hosting tips, or how to join SitGuru. I'm so happy to help!`;
  }
  return "Ask me about upcoming Pet Events, RSVPs, or how Planners & Managers set up, manage, and track Partner Events — I've got the cheerful scoop!";
}

/** @deprecated Prefer buildCommunityDelilahOpeningHint — Delilah owns Pet Events chat. */
export function buildCommunityRogueOpeningHint(
  ctx: CommunityEventCompanionContext,
) {
  return buildCommunityDelilahOpeningHint(ctx);
}
