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
      "SitGuru Pet Events are local pet-friendly gathers — browse nearby, tap **Attending?** Yes / Maybe / No, and meet the pack. [[cta:community_parent]]",
  },
  {
    question: "What are SitGuru community events?",
    answer:
      "SitGuru Pet Events are local pet-friendly gathers — browse nearby, tap **Attending?** Yes / Maybe / No, and meet the pack. [[cta:community_parent]]",
  },
  {
    question: "What pet events are coming up?",
    answer:
      "Tell me a city or the event name and I’ll check the live list for you. You can also browse Pet Events. [[cta:community_parent]]",
  },
  {
    question: "What's happening near me?",
    answer:
      "What’s your city? I’ll look through the live list, or you can browse Pet Events yourself. [[cta:community_parent]]",
  },
  {
    question: "How does I'm Going work?",
    answer:
      "On the card, tap **Yes**, **Maybe**, or **No**. You can do that as a guest, no account needed. [[cta:community_parent]]",
  },
  {
    question: "How does Attending Yes Maybe No work?",
    answer:
      "Tap **Yes**, **Maybe**, or **No** and the count updates right away. You can change your mind anytime. [[cta:community_parent]]",
  },
  {
    question: "Do I need a SitGuru account to RSVP?",
    answer:
      "Nope — you can tap **Yes / Maybe / No** as a guest! A free SitGuru account still helps you save favorites, meet Gurus, and stay in the pack long-term. [[cta:community_parent]]",
  },
  {
    question: "How do I join as a Pet Parent?",
    answer:
      "Create a **free Pet Parent account** in minutes — then RSVP with extras, find trusted local Gurus, and keep pet care in one cheerful place. I'll bring you back to your event after signup! [[cta:community_parent]]",
  },
  {
    question: "How do I join as a Pet Guru?",
    answer:
      "Future Gurus can join SitGuru for free, build a profile, and show up at pet events where Pet Parents are already gathering — such a fun way to meet local clients! [[cta:community_guru]]",
  },
  {
    question: "How do I join as an Ambassador?",
    answer:
      "Ambassadors grow the SitGuru pack — share events, invite Pet Parents and Gurus, and represent SitGuru locally. Pet events are perfect meetup spots — let's gooo! [[cta:community_ambassador]]",
  },
  {
    question: "Are pet events pet friendly?",
    answer:
      "Many are — look for the **Pet Friendly** badge on event cards! Always peek at the listing for leash, vaccine, or breed notes from the host so every pup has a great day. [[cta:community_parent]]",
  },
  {
    question: "Are community events pet friendly?",
    answer:
      "Many are — look for the **Pet Friendly** badge on event cards! Always peek at the listing for leash, vaccine, or breed notes from the host so every pup has a great day. [[cta:community_parent]]",
  },
  {
    question: "Are SitGuru pet events free?",
    answer:
      "Lots of listings are **free** gathers — others link to tickets or registration on the partner's site. The event page shows **Free** or ticket links so you know before you go! [[cta:community_parent]]",
  },
  {
    question: "Are SitGuru community events free?",
    answer:
      "Lots of listings are **free** gathers — others link to tickets or registration on the partner's site. The event page shows **Free** or ticket links so you know before you go! [[cta:community_parent]]",
  },
  {
    question: "Can I meet local Gurus at events?",
    answer:
      "Absolutely — Pet Events are one of the happiest ways to meet **local SitGuru Gurus** and Pet Parents near you, then book care on SitGuru when you're ready! [[cta:community_parent]]",
  },
  {
    question: "Who hosts these events?",
    answer:
      "Events are hosted by **SitGuru Partners** and local organizations — pet businesses, rescues, trainers, and pet-friendly venues. SitGuru reviews Partner listings before they publish. [[cta:community_parent]]",
  },
  {
    question: "How do I find events near me?",
    answer:
      "Search Pet Events by city, or ask me what's coming up and I'll use the live list. **Happening Near You** on the homepage shows local ones too. [[cta:community_parent]]",
  },
  {
    question: "How do I find pet-friendly places near me?",
    answer:
      "Open Pet Events and switch to **Pet-Friendly Places**, then pick Eat, Stay, Play, or Pet Services. [[cta:community_parent]]",
  },
  {
    question: "Where can I take my dog to eat?",
    answer:
      "In **Pet-Friendly Places**, choose **Eat & Drink** and search near your town. Those are spots marked okay for dogs. [[cta:community_parent]]",
  },
  {
    question: "Where are pet friendly hotels?",
    answer:
      "Hotels that take pets are under **Stay** in **Pet-Friendly Places**. [[cta:community_parent]]",
  },
  {
    question: "Where are dog parks near me?",
    answer:
      "Dog parks are under **Play** in **Pet-Friendly Places**. A regular park that allows dogs isn’t always a dog park. [[cta:community_parent]]",
  },
  {
    question: "Where is the nearest emergency vet?",
    answer:
      "Emergency vets are under **Pet Services** in **Pet-Friendly Places**. If it’s an emergency, call them and go. [[cta:community_parent]]",
  },
  {
    question: "How do I find a veterinarian near me?",
    answer:
      "Open **Pet-Friendly Places**, then **Pet Services**, for veterinarians, hospitals, ER, pet stores, and boarding on the same map. [[cta:community_parent]]",
  },
  {
    question: "What is the SitGuru pet friendliness rating?",
    answer:
      "It’s how good the visit is for you and your pet, not how good the food is. The paws tell you why. [[cta:community_parent]]",
  },
  {
    question: "What's the difference between RSVP and tickets?",
    answer:
      "**Attending? Yes / Maybe / No** on SitGuru is your RSVP so hosts know you're coming. If an event needs paid tickets or external registration, the listing links out — do both when required! [[cta:community_parent]]",
  },
  {
    question: "Can Gurus RSVP to events?",
    answer:
      "Yes! Gurus tap **Yes / Maybe / No** too — your RSVP shows in the Guru count so Pet Parents know trusted sitters will be there. [[cta:community_guru]]",
  },
  {
    question: "Can Ambassadors RSVP to events?",
    answer:
      "Yes — Ambassadors are encouraged to show up, represent SitGuru, and grow the local pack. Your RSVP counts toward Ambassador attendance! [[cta:community_ambassador]]",
  },
  {
    question: "What happens after I sign up?",
    answer:
      "After your free signup, you'll land back on the event to finish **Attending?**, explore more Pet Events, and optionally find Gurus near you on SitGuru. Welcome to the pack! [[cta:community_parent]]",
  },
  {
    question: "Are events on the SitGuru mobile app?",
    answer:
      "Yes — browse Pet Events in the **SitGuru mobile app**, RSVP, and share events with friends. Same pack, pocket-sized joy! [[cta:community_parent]]",
  },
  {
    question: "How do I share an event?",
    answer:
      "Use **Share from SitGuru** on the listing — copy the link, grab branded graphics, or post to social. Follow **@SitGuruOfficial** for pack highlights too! [[cta:social]]",
  },
  {
    question: "What if an event is cancelled?",
    answer:
      "Hosts can cancel in the Pet Event Manager — the listing updates and RSVP'd members can be notified. Always check the event page closer to the date for the latest status! [[cta:community_parent]]",
  },

  /* —— Pet Event Planners & Managers —— */
  {
    question:
      "How do Pet Event Planners and Managers publish Partner Events on SitGuru?",
    answer:
      "Open **Host an event**, write the draft, then hit **Submit for review**. Once it’s a Partner Event, it leads the feed.",
  },
  {
    question: "How do I set up a new pet event?",
    answer:
      "Open **Host an event**, start a draft, and send it in for review when it looks right.",
  },
  {
    question: "How do I host an event on SitGuru?",
    answer:
      "Open **Host an event**, send in your draft, then share it and watch the **Yes / Maybe / No** counts.",
  },
  {
    question: "How do I edit and manage a Partner Event after it is published?",
    answer:
      "In your Partner Dashboard, open **Pet Events**, then **Manage Event**. That’s where you edit, share, or cancel.",
  },
  {
    question: "Where do I edit an event after it is published?",
    answer:
      "Partner Dashboard → Pet Events → Edit on that event. Published Partner Events keep SitGuru Partner Event priority on the Pet Events map and lists!",
  },
  {
    question: "How do I track Yes Maybe No attendance on my event?",
    answer:
      "Your event card shows live **Yes / Maybe / No** counts, and admins can open the full roster if you need it.",
  },
  {
    question: "Can Pet Parents RSVP on event cards?",
    answer:
      "Yes! On Partner Event cards, **Attending?** offers **Yes**, **Maybe**, and **No** with live counters so planners can gauge interest — so helpful!",
  },
  {
    question: "What is the difference between a Partner Event and a Pet Event?",
    answer:
      "Partner Events are the ones you host from the Partner Dashboard, and they show up first. Other Pet Events fill in the rest of the map.",
  },
  {
    question: "What fields are required to publish a Partner Event?",
    answer:
      "You’ll want a title, start time, short description, a photo, and a city or venue. Then send it in for review.",
  },
  {
    question: "How do I promote or share my Partner Event?",
    answer:
      "Open **Promote / Share** on the event and you’ll get graphics, a QR code, and posts ready to go. [[cta:social]]",
  },
  {
    question: "How do I cancel a Partner Event?",
    answer:
      "In Pet Event Manager, open the **⋮** menu on that event and choose **Cancel**.",
  },
  {
    question: "Where is the Pet Event Manager?",
    answer:
      "Open **Pet Event Manager**, or start from **Host an event** and I’ll point you there.",
  },
  {
    question: "Do I need Partner access to host events?",
    answer:
      "Yes. Start from **Host an event**, and once you’re a Partner you can use **Pet Event Manager**.",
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
