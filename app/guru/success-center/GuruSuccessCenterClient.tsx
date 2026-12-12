// app/guru/success-center/GuruSuccessCenterClient.tsx
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarCheck, Gift, GraduationCap, MessageCircle, Search, UserRound, Wallet } from "lucide-react";
import type { HelpArticle } from "@/lib/help/articles";
import { indexResource, rankGuruResources } from "@/lib/guru/success-search.mjs";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type ResourceType = "guide" | "tip" | "policy" | "form" | "video" | "tool" | "page";
type ResourceSource = "Guru library" | "Dashboard tools" | "Help Center" | "SitGuru pages";

type GuruSuccessResourceRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  resource_type: Exclude<ResourceType, "tool" | "page">;
  status: "draft" | "published";
  tags: string[] | null;
  keywords: string[] | null;
  video_url: string | null;
  thumbnail_url: string | null;
  href: string | null;
  featured: boolean;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
};

type GuruResource = {
  id: string;
  title: string;
  description: string;
  category: string;
  type: ResourceType;
  source?: ResourceSource;
  tags: string[];
  keywords: string[];
  href?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  featured?: boolean;
  sortOrder?: number;
  estimatedReadMinutes?: number;
  whyItMatters?: string;
  sections?: Array<{
    title: string;
    body: string;
    bullets?: string[];
  }>;
  checklist?: string[];
  script?: string;
  proTips?: string[];
};

const fallbackGuruResources: GuruResource[] = [
  {
    id: "profile-setup",
    title: "Create a stronger Guru profile",
    description:
      "Improve your photo, bio, services, service area, trust signals, care details, and booking confidence so Pet Parents feel comfortable choosing you.",
    category: "Profile Growth",
    type: "guide",
    tags: ["Profile", "Trust", "Photos", "Bio"],
    keywords: ["profile", "bio", "photo", "photos", "about me", "trust", "reviews", "ratings", "stand out", "service area", "zip code"],
    featured: true,
    sortOrder: 10,
    estimatedReadMinutes: 6,
    whyItMatters:
      "Your profile is your storefront. A clear, complete, warm profile helps Pet Parents understand who you are, where you serve, what you offer, and why they can trust you with their pet.",
    sections: [
      {
        title: "What a strong Guru profile should answer",
        body: "Pet Parents should be able to quickly understand your care style, your service area, your experience, and what makes you dependable.",
        bullets: [
          "Who you are and why you love caring for pets",
          "What city, state, ZIP code, and service area you serve",
          "Which services you offer and when you are normally available",
          "What types of pets, routines, and care situations you are comfortable with",
          "How you communicate before, during, and after care",
        ],
      },
      {
        title: "Profile photo guidance",
        body: "Use a clear, friendly photo where your face is easy to see. Avoid blurry photos, screenshots, heavy filters, group photos, or photos where Pet Parents cannot tell who the Guru is.",
      },
      {
        title: "Bio guidance",
        body: "Write like a real local person, not a resume. Mention your care experience, the pets you love working with, your reliability, and what Pet Parents can expect when they book you.",
      },
    ],
    checklist: [
      "Clear profile photo uploaded",
      "Warm bio with real care experience",
      "City, state, ZIP code, and service area completed",
      "Services and pricing reviewed",
      "Availability current in My Calendar",
      "Pet care strengths and comfort level explained",
      "Profile reviewed for spelling, warmth, and professionalism",
    ],
    script:
      "Hi, I’m a local SitGuru who believes pets should feel safe, loved, and understood while their family is away. I’m reliable, communicative, and careful with routines, feeding instructions, walks, and updates. I’ll keep you informed with clear messages and PawReports so you always know how your pet is doing.",
    proTips: [
      "Mention your local service area by name so nearby Pet Parents feel like you are truly available to them.",
      "Use specific care examples instead of saying only that you love animals.",
      "Update your profile after every few bookings as you learn what Pet Parents ask most often.",
    ],
  },
  {
    id: "earn-more",
    title: "Increase bookings and earnings",
    description:
      "Use availability, fast replies, repeat-client habits, smart pricing, My Calendar, and strong service quality to grow your Guru business.",
    category: "Earnings",
    type: "tip",
    tags: ["Bookings", "Profit", "Growth", "Repeat Clients"],
    keywords: ["earn", "earnings", "money", "profit", "pricing", "rate", "increase", "more bookings", "repeat clients", "grow", "calendar"],
    featured: true,
    sortOrder: 20,
    estimatedReadMinutes: 7,
    whyItMatters:
      "More bookings usually come from a mix of visibility, trust, availability, quick replies, strong care, and repeat-client habits. Gurus should treat their dashboard like a small business workstation.",
    sections: [
      {
        title: "Keep availability accurate",
        body: "Pet Parents are more likely to book when your calendar, service area, and services look current. Outdated availability creates friction and missed opportunities.",
        bullets: [
          "Review My Calendar weekly",
          "Block off dates you cannot work",
          "Add peak-time pricing only where it makes sense",
          "Keep service distance realistic so you can arrive on time",
        ],
      },
      {
        title: "Reply quickly and warmly",
        body: "Fast replies help Pet Parents feel heard. Even a short confirmation builds confidence while you review details.",
        bullets: [
          "Acknowledge new messages quickly",
          "Confirm dates, times, pets, access, and routine details",
          "Use a helpful tone instead of short one-word replies",
        ],
      },
      {
        title: "Earn repeat clients",
        body: "Repeat clients are built through reliability. Great PawReports, thoughtful photos, and specific final notes create confidence for the next booking.",
      },
    ],
    checklist: [
      "Calendar reviewed this week",
      "Service pricing reviewed",
      "Profile photo and bio current",
      "Messages answered promptly",
      "PawReports completed with clear updates",
      "Final notes are specific and warm",
      "Reviews monitored for improvement areas",
    ],
    script:
      "Thank you for reaching out. I’d be happy to help. I’m going to review the dates, care instructions, and your pet’s routine so I can confirm everything and make sure this is a great fit.",
    proTips: [
      "Do not price yourself so low that care quality or travel time suffers.",
      "Strong communication can matter as much as price.",
      "Repeat clients are often easier to serve and more profitable than one-time bookings.",
    ],
  },
  {
    id: "visit-checklist",
    title: "Before every visit checklist",
    description:
      "Confirm care instructions, access details, feeding, medication, emergency contacts, routines, walk expectations, and update expectations before every visit.",
    category: "Care Standards",
    type: "guide",
    tags: ["Care", "Checklist", "Visit", "Safety"],
    keywords: ["visit", "checklist", "before", "care", "feeding", "medication", "routine", "instructions", "access", "keys", "walk", "emergency"],
    featured: true,
    sortOrder: 30,
    estimatedReadMinutes: 5,
    whyItMatters:
      "Most care problems can be prevented before the visit begins. Confirming instructions protects the pet, the Pet Parent, the Guru, and the SitGuru booking record.",
    sections: [
      {
        title: "Confirm the basics",
        body: "Before you arrive, make sure the booking details are clear and that you know exactly what care is expected.",
        bullets: [
          "Date, arrival window, and expected visit length",
          "Pet names, routines, temperament, and special needs",
          "Feeding, water, medication, potty, litter, walk, and play instructions",
          "Access instructions, keys, gate codes, parking, and alarm details",
        ],
      },
      {
        title: "Confirm emergency details",
        body: "Know who to contact and what to do if something feels wrong, unsafe, or unclear.",
        bullets: [
          "Pet Parent contact information",
          "Emergency contact or nearby backup contact",
          "Veterinarian information when provided",
          "Support path for urgent SitGuru questions",
        ],
      },
    ],
    checklist: [
      "Booking date and time confirmed",
      "Access instructions confirmed",
      "Feeding and water instructions confirmed",
      "Medication instructions confirmed if applicable",
      "Walk/potty/litter routine confirmed",
      "Emergency contacts reviewed",
      "PawReport expectations confirmed",
    ],
    script:
      "Before the visit, I want to confirm a few details so I can provide the best care: access instructions, feeding or medication needs, walk or potty routine, emergency contacts, and any updates you would like included in the PawReport.",
    proTips: [
      "Never guess on medication, access, or safety instructions.",
      "Ask before the visit instead of waiting until you are at the door.",
      "Use the pet’s name in updates to make the care feel personal.",
    ],
  },
  {
    id: "communication",
    title: "Communicating with Pet Parents",
    description:
      "Use clear, warm, professional messages before, during, and after each booking to build trust and encourage repeat clients.",
    category: "Communication",
    type: "guide",
    tags: ["Messages", "Updates", "Trust", "Clients"],
    keywords: ["message", "messages", "communicate", "communication", "updates", "pet parent", "client", "difficult", "concern"],
    featured: true,
    sortOrder: 40,
    estimatedReadMinutes: 6,
    whyItMatters:
      "Pet Parents are trusting you with family. Good communication reduces anxiety, prevents misunderstandings, and turns a normal visit into a premium experience.",
    sections: [
      {
        title: "Before the booking",
        body: "Confirm the details and set expectations. Be friendly, professional, and specific.",
        bullets: ["Confirm date, time, and service", "Ask about access and routines", "Confirm how they prefer updates"],
      },
      {
        title: "During care",
        body: "Use PawReport Live and messages to show what is happening. Good updates are specific, calm, and useful.",
        bullets: ["Share photos when appropriate", "Mention food, water, potty, walks, mood, or play", "Avoid vague updates like only saying everything is fine"],
      },
      {
        title: "After the visit",
        body: "Close with a clear final note. Let the Pet Parent know how the pet did and anything they should know when they return.",
      },
    ],
    checklist: [
      "Message is warm and professional",
      "Pet names are used correctly",
      "Instructions are repeated back when needed",
      "Updates are specific and helpful",
      "Concerns are handled calmly",
      "Final summary is completed",
    ],
    script:
      "Hi, I just arrived and started the visit. I’ll follow the care instructions and send updates through the PawReport so you can see how everything is going.",
    proTips: [
      "Tone matters. Use calm, confident wording.",
      "Specific updates build more trust than generic updates.",
      "Do not argue in messages. Stay professional and move support issues to SitGuru when needed.",
    ],
  },
  {
    id: "bookings-command-center",
    title: "Use the Bookings & PawReports dashboard",
    description:
      "Open a booking, message the Pet Parent, start or continue a PawReport, begin a live walk, add updates, and complete the care summary.",
    category: "Bookings",
    type: "guide",
    tags: ["Bookings", "PawReports", "Messages", "Live Walk"],
    keywords: ["booking", "bookings", "pawreport", "paw report", "start pawreport", "continue pawreport", "live walk", "message pet parent"],
    featured: true,
    sortOrder: 15,
    estimatedReadMinutes: 6,
    whyItMatters:
      "The Bookings & PawReports area should work like the Guru’s daily workstation. This is where you manage the booking, care communication, visit updates, and completion summary.",
    sections: [
      {
        title: "What to do when a booking starts",
        body: "Open the booking from your dashboard or bookings page and confirm the care details before beginning the visit.",
        bullets: ["Review Pet Parent instructions", "Message if anything is unclear", "Start PawReport Live when care begins", "Start Live Walk only when walking is part of the booking"],
      },
      {
        title: "What to save during care",
        body: "Use the dashboard to record what matters for the visit and make the Pet Parent feel connected.",
        bullets: ["Photos", "Potty details", "Food and water", "Medication if applicable", "Mood and play", "Walk duration and distance when used"],
      },
    ],
    checklist: ["Booking opened", "Instructions reviewed", "PawReport started", "Walk tracking used if needed", "Photos and notes added", "Final summary completed"],
    script:
      "I’ve started the PawReport for this visit and will keep updates here so you have a clear record of how everything goes.",
    proTips: ["Start the PawReport when care begins, not after you leave.", "Use the final note to summarize the visit like a professional care record."],
  },
  {
    id: "pawreport-live-walk",
    title: "PawReport Live and live walk tracking",
    description:
      "Start PawReport Live from a booking, start or pause a walk, resume when needed, end the walk, and save distance, duration, photos, notes, and care updates.",
    category: "PawReport",
    type: "guide",
    tags: ["PawReport Live", "Live Walk", "GPS", "Care Updates"],
    keywords: ["pawreport live", "live walk", "walk tracking", "gps", "start walk", "pause walk", "resume walk", "end walk", "distance", "duration", "location"],
    featured: true,
    sortOrder: 22,
    estimatedReadMinutes: 7,
    whyItMatters:
      "PawReport Live is one of SitGuru’s signature trust-building features. It gives Pet Parents a clear care record and helps Gurus show the value of the care they provided.",
    sections: [
      {
        title: "How to use PawReport Live",
        body: "Start the PawReport when the visit begins. Add updates during the visit instead of trying to remember everything afterward.",
        bullets: ["Start PawReport Live", "Add photos and care notes", "Record potty, food, water, mood, medication, and play", "Complete the final summary"],
      },
      {
        title: "How to use live walk tracking",
        body: "When walking is part of the booking, allow location access and use Start Walk, Pause, Resume, and End Walk so the walk summary is saved.",
        bullets: ["Allow location access", "Start the walk when the walk begins", "Pause only when needed", "End the walk when complete", "Save the final walk summary"],
      },
    ],
    checklist: ["Location access allowed", "PawReport started", "Walk started if included", "Updates added", "Photos added", "Walk ended", "Final summary saved"],
    script:
      "I started PawReport Live and will use it for photos, care notes, and walk tracking during the visit.",
    proTips: ["Photos should be clear and appropriate.", "Walk tracking should only be used for actual walking care.", "A strong final note helps earn trust and repeat bookings."],
  },
  {
    id: "reviews-trust-signals",
    title: "Reviews, ratings, and trust signals",
    description:
      "Learn how completed booking reviews work, how Pet Parents rate care, how ratings appear on public Guru profiles, and how to use feedback to grow trust.",
    category: "Reviews",
    type: "guide",
    tags: ["Reviews", "Ratings", "Trust", "Public Profile"],
    keywords: ["review", "reviews", "rating", "ratings", "stars", "feedback", "would book again", "trust", "public profile", "new guru"],
    featured: true,
    sortOrder: 24,
    estimatedReadMinutes: 5,
    whyItMatters:
      "Reviews help Pet Parents make confident decisions. New Gurus can still build trust through a complete profile, strong communication, and excellent PawReports until reviews are earned.",
    sections: [
      {
        title: "How reviews should work",
        body: "Reviews should come from real completed SitGuru bookings. Pet Parents may leave star ratings, written feedback, and a would-book-again signal after care is complete.",
      },
      {
        title: "How to earn better reviews",
        body: "Great reviews are usually earned through reliability, warmth, communication, photos, PawReports, and careful attention to the pet’s routine.",
        bullets: ["Arrive prepared", "Follow instructions", "Use PawReport Live", "Send thoughtful updates", "Complete a specific final note"],
      },
    ],
    checklist: ["Care instructions followed", "PawReport completed", "Photos added", "Final note specific", "Professional communication used", "Feedback reviewed"],
    script:
      "Thank you for trusting me with your pet. I completed the PawReport with photos and notes from the visit. I’d be grateful for your feedback when you have a chance.",
    proTips: ["Never pressure a Pet Parent for a review.", "Use feedback as coaching.", "New Guru is better than fake or inflated ratings."],
  },
  {
    id: "sitguru-only-payments",
    title: "SitGuru-only payments and payout setup",
    description:
      "Learn how Pet Parents pay through SitGuru only, how Gurus set up Stripe payouts, how tips and credits are tracked, and why off-platform payments are not used.",
    category: "Payments",
    type: "policy",
    tags: ["Payments", "Stripe", "Payouts", "Tips", "Credits"],
    keywords: ["payment", "payments", "checkout", "stripe", "payout", "tip", "tips", "credit", "promo", "gift card", "pawperks", "petperks", "off platform", "venmo", "zelle", "cash app", "paypal", "cash"],
    featured: true,
    sortOrder: 50,
    estimatedReadMinutes: 8,
    whyItMatters:
      "Keeping payment inside SitGuru protects the booking record, receipt, support history, PawReport, reviews, credits, tips, referral tracking, and payout tracking.",
    sections: [
      {
        title: "How Pet Parents should pay",
        body: "Pet Parents should pay for SitGuru bookings through SitGuru checkout only. Available checkout options may include card, Apple Pay, Google Pay, Link by Stripe, saved payment methods, credits, promo codes, gift cards, and optional tips when available.",
      },
      {
        title: "What Gurus should not accept for SitGuru bookings",
        body: "Gurus should not request or accept off-platform payment for SitGuru bookings.",
        bullets: ["Cash", "Venmo", "Zelle", "Cash App", "PayPal", "Checks", "Direct bank transfer", "Personal card reader", "Any outside payment arrangement"],
      },
      {
        title: "Payout setup",
        body: "Gurus should complete Stripe payout setup so eligible booking payouts, tips, referral earnings, or commissions can be tracked and paid correctly.",
      },
    ],
    checklist: ["Stripe payout setup completed", "Booking paid through SitGuru", "No off-platform payment requested", "Tips tracked through SitGuru", "Payout status reviewed", "Support contacted if something looks wrong"],
    script:
      "For everyone’s protection, SitGuru bookings and payments stay inside SitGuru. Please use the SitGuru checkout link so the booking, receipt, PawReport, support record, and payout tracking stay connected.",
    proTips: ["Do not move a SitGuru booking to private payment.", "Keep all booking-related payment questions inside SitGuru support.", "Use the dashboard as your earnings record."],
  },
  {
    id: "safety",
    title: "Pet safety and emergency basics",
    description:
      "Know what to do when something feels unsafe, a pet seems sick, access fails, GPS permissions do not work, instructions are unclear, or urgent support is needed.",
    category: "Trust & Safety",
    type: "guide",
    tags: ["Safety", "Emergency", "Support", "Trust"],
    keywords: ["safe", "safety", "emergency", "urgent", "hurt", "sick", "problem", "incident", "support", "danger", "gps", "location"],
    sortOrder: 60,
    estimatedReadMinutes: 6,
    whyItMatters:
      "Safety comes before convenience. Gurus should act quickly, communicate clearly, and avoid guessing when a pet, home, or access situation feels unsafe or unclear.",
    sections: [
      {
        title: "When something feels wrong",
        body: "Pause and prioritize the pet’s wellbeing. If there is an immediate emergency, follow the emergency instructions provided by the Pet Parent and contact the appropriate emergency help.",
      },
      {
        title: "Common safety situations",
        body: "Use clear judgment and contact the Pet Parent or SitGuru support when needed.",
        bullets: ["Pet appears sick or injured", "Pet escapes or cannot be located", "Access instructions fail", "Home or area feels unsafe", "Medication instructions are unclear", "GPS/location permissions do not work"],
      },
    ],
    checklist: ["Pet safety prioritized", "Pet Parent contacted when needed", "Emergency contact used when needed", "Support contacted for urgent platform issues", "Incident details documented", "Final update written clearly"],
    script:
      "I want to make sure I handle this correctly. I’m seeing an issue with [brief issue]. I’m going to follow the care instructions, keep the pet safe, and contact support if needed.",
    proTips: ["Never guess with medication.", "Do not enter a location that feels unsafe.", "Document what happened calmly and factually."],
  },
  {
    id: "forms",
    title: "Forms and templates",
    description:
      "A practical area for visit notes, intake forms, pet routine forms, client message templates, and printable Guru documents.",
    category: "Forms",
    type: "form",
    tags: ["Forms", "Templates", "Notes", "Documents"],
    keywords: ["form", "forms", "template", "templates", "notes", "intake", "document", "printable"],
    sortOrder: 70,
    estimatedReadMinutes: 4,
    whyItMatters:
      "Templates help Gurus stay consistent, professional, and organized. They also help new Gurus learn what information matters before and during care.",
    sections: [
      {
        title: "Useful future templates",
        body: "The Guru Success Center can grow into a practical library of copy-ready forms and message templates.",
        bullets: ["Pre-visit confirmation message", "Pet routine intake form", "Medication confirmation checklist", "Drop-in visit notes", "Dog walk summary", "Post-visit thank you message"],
      },
    ],
    checklist: ["Use templates as a starting point", "Personalize messages", "Confirm details before care", "Save important notes in the booking record"],
    script:
      "Hi, I’m confirming your pet’s care routine for the upcoming booking. Please let me know if anything changed with feeding, medication, access, walks, or emergency contacts.",
    proTips: ["Templates should sound human, not robotic.", "Always personalize with the pet’s name.", "Do not use templates to replace careful reading of instructions."],
  },
  {
    id: "training-videos",
    title: "Guru Training Videos",
    description:
      "A YouTube-style training library for profile coaching, PawReport Live walkthroughs, care standards, safety tips, communication, and earnings guidance.",
    category: "Training Videos",
    type: "video",
    tags: ["Videos", "Training", "Academy", "Lessons"],
    keywords: ["video", "videos", "training", "watch", "lesson", "academy", "youtube", "learn"],
    featured: true,
    sortOrder: 80,
    estimatedReadMinutes: 3,
    whyItMatters:
      "Training videos make onboarding easier and help Gurus improve without needing one-on-one coaching for every topic.",
    sections: [
      {
        title: "Recommended video tracks",
        body: "This section is ready for future embedded or linked videos.",
        bullets: ["Profile setup", "Getting your first booking", "Using PawReport Live", "Live walk tracking", "Communication with Pet Parents", "Payment and payout setup", "Safety and emergency basics"],
      },
    ],
    checklist: ["Add thumbnail", "Add video link", "Add category", "Feature important onboarding videos", "Keep titles clear and searchable"],
    script: "Training video coming soon.",
    proTips: ["Keep videos short and practical.", "Use real SitGuru workflows.", "Add videos for the questions Gurus ask most often."],
  },
];

const dashboardResources: GuruResource[] = [
  { id: "tool-profile", title: "Manage your Guru profile", description: "Update your bio, profile photo, services and service area. Review your public-facing information.", category: "Profile Growth", type: "tool", tags: ["Profile", "Getting started"], keywords: ["edit profile", "account", "gallery", "photos", "video", "zip code", "location", "public profile", "name", "service area"], href: "/guru/dashboard/profile" },
  { id: "tool-bookings", title: "Bookings & PawReports", description: "Manage booking requests, upcoming visits, and PawReport Live from your own dashboard.", category: "Bookings", type: "tool", tags: ["Bookings", "PawReport"], keywords: ["booking request", "cancel booking", "reservation", "pet parent", "my clients", "visit", "live walk", "gps", "paw report", "dog walking"], href: "/guru/dashboard/bookings" },
  { id: "tool-referrals", title: "Referral codes & rewards", description: "Find your referral code, share SitGuru with your community, and review your own referral activity.", category: "Earnings", type: "tool", tags: ["Referrals", "Growth"], keywords: ["referral link", "referral code", "refer a friend", "ambassador", "share code", "reward", "commission", "referral credit", "invite clients"], href: "/guru/dashboard/referrals" },
  { id: "tool-availability", title: "My Calendar & availability", description: "Keep your schedule and service availability up to date so Pet Parents can request care.", category: "Bookings", type: "tool", tags: ["Calendar", "Scheduling"], keywords: ["calendar", "availability", "schedule", "dates", "block time", "holiday", "time off", "hours"], href: "/guru/dashboard/availability" },
  { id: "tool-pricing", title: "Services & pricing", description: "Review your service offerings and rates in your Guru dashboard.", category: "Earnings", type: "tool", tags: ["Pricing", "Services"], keywords: ["rate", "price", "cost", "pricing", "holiday rate", "dog walking", "boarding", "drop in", "house sitting", "service"], href: "/guru/dashboard/pricing" },
  { id: "tool-earnings", title: "My earnings & payouts", description: "View your own earnings and payout information and review payment setup.", category: "Payments", type: "tool", tags: ["Earnings", "Payments"], keywords: ["stripe", "bank", "payout", "income", "payment status", "money", "tips", "paid", "deposit", "transactions"], href: "/guru/dashboard/earnings" },
  { id: "tool-messages", title: "SitGuru Messenger", description: "Open your own conversations and communicate with Pet Parents through SitGuru.", category: "Communication", type: "tool", tags: ["Messages", "Clients"], keywords: ["message", "inbox", "chat", "unread", "conversation", "notification", "contact pet parent", "red message"], href: "/guru/dashboard/messages" },
  { id: "tool-university", title: "Guru University", description: "Access your training and onboarding steps, learning materials, and certification progress.", category: "Training Videos", type: "tool", tags: ["Training", "Onboarding"], keywords: ["training", "academy", "university", "certification", "certificate", "badge", "onboarding", "lesson", "quiz", "pet cpr"], href: "/guru/dashboard/university" },
  { id: "tool-settings", title: "Account settings", description: "Open your Guru account settings to manage available preferences.", category: "Account & Support", type: "tool", tags: ["Settings", "Account"], keywords: ["account settings", "notifications", "preferences", "message sounds", "chime", "password", "privacy", "email", "settings"], href: "/guru/dashboard/settings" },
  { id: "tool-screening", title: "Background check", description: "Review your own background check and screening steps.", category: "Trust & Safety", type: "tool", tags: ["Screening", "Trust"], keywords: ["background check", "screening", "verification", "identity", "onboarding", "trust badge"], href: "/guru/dashboard/background-check" },
  { id: "tool-support", title: "Contact SitGuru support", description: "Contact the SitGuru team for help with issues that the resource library cannot resolve.", category: "Account & Support", type: "tool", tags: ["Help", "Support"], keywords: ["help", "contact support", "report a problem", "technical issue", "customer service", "account help", "bug"], href: "/contact" },
];
const siteResources: GuruResource[] = [
  {id:"site-public-gurus",title:"Find a Guru · Public profiles",description:"Explore publicly listed Gurus by name, location, service and care experience.",category:"Community",type:"page",source:"SitGuru pages",tags:["Public profiles","Directory"],keywords:["find a guru","people","user","users","member","name","search profiles","directory","pet sitters","dog walkers"],href:"/search"},
  {id:"site-reads",title:"SitGuru Reads & Listens",description:"Explore shared pet care books, podcasts, videos, articles and creator resources.",category:"Learning & Community",type:"page",source:"SitGuru pages",tags:["Podcasts","Books","Creators"],keywords:["reads","listen","magazine","reading","audio","video","creator","wellness","training"],href:"/reads"},
  {id:"site-events",title:"Community events",description:"Discover pet events, connect with your local pet community, and explore outreach opportunities.",category:"Learning & Community",type:"page",source:"SitGuru pages",tags:["Events","Community"],keywords:["event","local","networking","community","meetup","outreach"],href:"/events"},
  {id:"site-programs",title:"SitGuru programs",description:"Discover available SitGuru community programs and opportunities.",category:"Community",type:"page",source:"SitGuru pages",tags:["Programs","Community"],keywords:["program","perks","rewards","veterans","military","community","benefits"],href:"/programs"},
  {id:"site-ambassadors",title:"Ambassador program",description:"Learn about SitGuru's Ambassador community and growth opportunities.",category:"Community",type:"page",source:"SitGuru pages",tags:["Ambassadors","Growth"],keywords:["ambassador","refer","referrals","community","outreach"],href:"/ambassadors"},
  {id:"site-partners",title:"SitGuru Partner Network",description:"Learn about partnering with local pet care professionals, organizations, and brands.",category:"Community",type:"page",source:"SitGuru pages",tags:["Partners","Growth"],keywords:["partner","partnership","groomer","network","collaboration"],href:"/partners"},
  {id:"site-terms",title:"Terms of service",description:"Review SitGuru's official terms and applicable platform policies.",category:"Trust & Safety",type:"policy",source:"SitGuru pages",tags:["Terms","Policies"],keywords:["terms","rules","agreement","policy","cancellation","responsibility"],href:"/terms"},
  {id:"site-privacy",title:"Privacy policy",description:"Review SitGuru's privacy practices and information about your data.",category:"Trust & Safety",type:"policy",source:"SitGuru pages",tags:["Privacy","Policies"],keywords:["privacy","data","personal information","account","security","cookies"],href:"/privacy"},
];
const builtInResources: GuruResource[] = [
  ...fallbackGuruResources,
  ...siteResources,
  ...dashboardResources.map((resource): GuruResource => ({ ...resource, source: "Dashboard tools" })),
];
const shortcutIcons = { "tool-profile": UserRound, "tool-bookings": CalendarCheck, "tool-referrals": Gift, "tool-earnings": Wallet, "tool-messages": MessageCircle, "tool-university": GraduationCap };
const shortcutIds = ["tool-bookings","tool-referrals","tool-university","tool-messages","tool-earnings","tool-profile"] as const;
function getSource(resource: GuruResource): ResourceSource { return resource.source || "Guru library"; }

function mapHelpArticle(article: HelpArticle): GuruResource {
  const audience = { guru: "Guru", parent: "Pet Parent", ambassador: "Ambassador", all: "All members" }[article.audience];
  const href = safeResourceUrl(article.href);
  return {
    id: `help:${article.slug}`, title: article.title, description: article.summary,
    category: article.category, type: "guide", source: "Help Center",
    tags: [audience, ...article.tags], keywords: [audience, "help center", ...article.keywords],
    href: href?.startsWith("/help/") ? href : `/help/insights/${encodeURIComponent(article.slug)}`,
  };
}

function ResourceAction({ resource, onOpen }: { resource: GuruResource; onOpen: (resource: GuruResource) => void }) {
  return (resource.type === "tool" || resource.source === "Help Center" || resource.source === "SitGuru pages") && resource.href
    ? <Link className="sgsc-open-link" href={resource.href}>{resource.type === "tool" ? "Open tool" : resource.source === "Help Center" ? "Read article" : "Open page"} <ArrowRight size={15} aria-hidden="true" /></Link>
    : <button type="button" className="sgsc-open-link" onClick={() => onOpen(resource)}>View resource <ArrowRight size={15} aria-hidden="true" /></button>;
}

const quickSearches = [
  "How do I start a PawReport?",
  "How do I start and stop a live walk?",
  "How do reviews and ratings work?",
  "How do I get more bookings?",
  "How do I use My Calendar and pricing?",
  "How can I improve my profile?",
  "What should I do before a visit?",
  "How do payments work?",
  "How do Pet Parents pay through SitGuru only?",
  "How do I set up Stripe payouts?",
  "Can I accept Venmo, Zelle, PayPal, Cash App, or cash?",
  "How should I message a Pet Parent?",
  "What should I do in an emergency?",
  "Where can I find training videos?",
  "Where is my referral code?",
  "How do I manage notifications?",
  "How do I complete Guru University?",
];

const fallbackCategories = [
  "Bookings",
  "PawReport",
  "Earnings",
  "Profile Growth",
  "Reviews",
  "Care Standards",
  "Communication",
  "Payments",
  "Training Videos",
  "Forms",
  "Trust & Safety",
  "Account & Support",
];

function mapRowToResource(row: GuruSuccessResourceRow): GuruResource {
  const fallback = fallbackGuruResources.find((resource) => resource.id === row.id);

  return {
    ...fallback,
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    type: row.resource_type,
    tags: row.tags || fallback?.tags || [],
    keywords: row.keywords || fallback?.keywords || [],
    href: row.href || fallback?.href,
    videoUrl: row.video_url || fallback?.videoUrl,
    thumbnailUrl: row.thumbnail_url || fallback?.thumbnailUrl,
    featured: row.featured,
    sortOrder: row.sort_order || fallback?.sortOrder || 0,
  };
}

function getResourceTypeLabel(type: ResourceType) {
  const labels: Record<ResourceType, string> = {
    guide: "Guide",
    tip: "Tip",
    policy: "Policy",
    form: "Form",
    video: "Video",
    tool: "Dashboard tool",
    page: "SitGuru page",
  };

  return labels[type];
}

function sortResources(resources: GuruResource[]) {
  return [...resources].sort((a, b) => {
    const featuredDifference = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (featuredDifference !== 0) return featuredDifference;
    return (a.sortOrder || 0) - (b.sortOrder || 0);
  });
}

function Card({
  children,
  className = "",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div id={id} className={`sgsc-card ${className}`}>
      {children}
    </div>
  );
}

function safeResourceUrl(value?: string) {
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value)) return undefined;
  try {
    if (value.startsWith("/") && !value.startsWith("//")) {
      const url = new URL(value, "https://www.sitguru.com");
      return url.origin === "https://www.sitguru.com" ? url.pathname + url.search + url.hash : undefined;
    }
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch { return undefined; }
}

function ResourceDetail({ resource }: { resource: GuruResource }) {
  const href = safeResourceUrl(resource.href);
  const video = safeResourceUrl(resource.videoUrl);
  const [copyStatus, setCopyStatus] = useState("");
  async function copyScript() {
    try { await navigator.clipboard.writeText(resource.script || ""); setCopyStatus("Copied!"); }
    catch { setCopyStatus("Unable to copy automatically. Select the message text to copy it."); }
  }
  return (
    <div className="sgsc-detail">
      <div className="sgsc-detail-intro">
        <div>
          <p className="sgsc-muted-label">{getResourceTypeLabel(resource.type)} · {resource.category}</p>
          <div role="heading" aria-level={3} className="sgsc-detail-title">
            {resource.title}
          </div>
          <p className="sgsc-detail-copy">{resource.whyItMatters || resource.description}</p>
        </div>
        {resource.estimatedReadMinutes ? <div className="sgsc-read-time">{resource.estimatedReadMinutes} min read</div> : null}
      </div>

      {href || video ? <div className="sgsc-detail-actions">{href ? <a className="sgsc-open-link" href={href} target={href.startsWith("/") ? undefined : "_blank"} rel="noreferrer">Open {resource.type === "tool" ? "dashboard tool" : "resource"}</a> : null}{video ? <a className="sgsc-open-link" href={video} target="_blank" rel="noreferrer">Watch video</a> : null}</div> : null}
      {resource.sections?.length ? (
        <div className="sgsc-detail-sections">
          {resource.sections.map((section) => (
            <section key={section.title} className="sgsc-detail-section">
              <div role="heading" aria-level={4} className="sgsc-detail-section-title">
                {section.title}
              </div>
              <p>{section.body}</p>
              {section.bullets?.length ? (
                <ul>
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      ) : null}

      <div className="sgsc-detail-grid">
        {resource.checklist?.length ? (
          <section className="sgsc-detail-panel">
            <div role="heading" aria-level={4} className="sgsc-detail-panel-title">
              Guru checklist
            </div>
            <div className="sgsc-check-list">
              {resource.checklist.map((item) => (
                <div key={item} className="sgsc-check-item">
                  <span>✓</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {resource.proTips?.length ? (
          <section className="sgsc-detail-panel sgsc-detail-panel-soft">
            <div role="heading" aria-level={4} className="sgsc-detail-panel-title">
              Pro tips
            </div>
            <div className="sgsc-tip-list">
              {resource.proTips.map((tip) => (
                <p key={tip}>{tip}</p>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {resource.script ? (
        <section className="sgsc-script-box">
          <p className="sgsc-muted-label">Copy-ready message</p>
          <p>{resource.script}</p>
          <button type="button" className="sgsc-category-button" onClick={copyScript}>Copy message</button>
          <span role="status">{copyStatus}</span>
        </section>
      ) : null}
    </div>
  );
}

export default function GuruSuccessCenterClient({ helpArticles }: { helpArticles: HelpArticle[] }) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<ResourceType | "">("");
  const [sourceFilter, setSourceFilter] = useState<ResourceSource | "">("");
  const [visibleCount, setVisibleCount] = useState(12);
  const [guruResources, setGuruResources] = useState<GuruResource[]>(builtInResources);
  const resources = useMemo(() => [...guruResources, ...helpArticles.map(mapHelpArticle)], [guruResources, helpArticles]);
  const [loadingResources, setLoadingResources] = useState(true);
  const [resourceLoadError, setResourceLoadError] = useState("");
  const [activeResourceId, setActiveResourceId] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadPublishedResources() {
      setLoadingResources(true);
      setResourceLoadError("");

      // Page through every published record; preserve the built-in guides and tools.
      const rows: GuruSuccessResourceRow[] = [];
      const pageSize = 100;
      let failed = false;
      try {
        for (let offset = 0; mounted; offset += pageSize) {
          const { data, error } = await supabase
            .from("guru_success_resources")
            .select("id,title,description,category,resource_type,status,tags,keywords,video_url,thumbnail_url,href,featured,sort_order,created_at,updated_at")
            .eq("status", "published")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(offset, offset + pageSize - 1);
          if (error) { failed = true; break; }
          const page = (data || []) as GuruSuccessResourceRow[];
          rows.push(...page);
          if (page.length < pageSize) break;
        }
      } catch { failed = true; }
      if (!mounted) return;
      const merged = new Map(builtInResources.map(resource => [resource.id, resource]));
      for (const row of rows) {
        if (row.status === "published" && !dashboardResources.some(tool => tool.id === row.id)) merged.set(row.id, mapRowToResource(row));
      }
      setGuruResources([...merged.values()]);
      if (failed) setResourceLoadError("Some live resources could not be loaded. Built-in guides and dashboard tools remain available.");
      setLoadingResources(false);
    }

    loadPublishedResources();

    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => Array.from(new Set([...fallbackCategories, ...resources.map(resource => resource.category)])).filter(Boolean), [resources]);
  const isSearching = Boolean(query.trim() || categoryFilter || typeFilter || sourceFilter);
  const indexedResources = useMemo(() => resources.map(indexResource), [resources]);
  const filteredResources = useMemo(() => {
    const pool = indexedResources.filter(({ resource }) => (!categoryFilter || resource.category === categoryFilter) && (!typeFilter || resource.type === typeFilter) && (!sourceFilter || getSource(resource) === sourceFilter));
    return query.trim() ? rankGuruResources(pool, query) : sortResources(pool.map(item => item.resource));
  }, [query, categoryFilter, typeFilter, sourceFilter, indexedResources]);
  const featuredResources = useMemo(() => sortResources(resources.filter(resource => resource.featured)).slice(0, 6), [resources]);
  const activeResource = resources.find(resource => resource.id === activeResourceId);
  const videoResources = resources.filter(resource => resource.type === "video" && Boolean(resource.videoUrl));
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById("guru-search-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function runSearch(value: string) {
    setCategoryFilter(""); setTypeFilter(""); setSourceFilter(""); setQuery(value); setActiveResourceId(""); setVisibleCount(12);
    window.requestAnimationFrame(() => document.getElementById("guru-search-results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function clearSearch() {
    setQuery(""); setCategoryFilter(""); setTypeFilter(""); setSourceFilter(""); setActiveResourceId(""); setVisibleCount(12);
  }

  function openResource(resource: GuruResource) {
    setActiveResourceId(resource.id);
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        document.getElementById("guru-resource-detail")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  return (
    <main className="sgsc-page platform-light-surface">
      <section className="sgsc-shell">
        <div className="sgsc-topbar">
          <div>
            <p className="sgsc-eyebrow">Guru Support</p>
            <div role="heading" aria-level={1} className="sgsc-page-title">
              Guru Success Center
            </div>
            <p className="sgsc-page-copy">
              Search answers, training, forms, resources, checklists, message templates, and tips to help Gurus provide excellent care, grow bookings, and earn more through SitGuru.
            </p>
          </div>

          <Link href="/guru/dashboard" className="sgsc-back-link">
            Back to dashboard
          </Link>
        </div>

        {resourceLoadError ? <div className="sgsc-notice">{resourceLoadError}</div> : null}

        <Card className="sgsc-hero-card">
          <div className="sgsc-hero">
            <p className="sgsc-hero-kicker">YOUR GURU GROWTH HUB</p>
            <div role="heading" aria-level={2} className="sgsc-hero-title">
              Find answers. Build confidence. Grow your bookings.
            </div>
            <p className="sgsc-hero-copy">
              One search for Guru guides, checklists, published Help Center articles, training, policies, referrals, and your dashboard tools.
            </p>

            <form role="search" onSubmit={handleSubmit} className="sgsc-search-form">
              <div className="sgsc-input-wrap"><Search aria-hidden="true" size={23} className="sgsc-input-icon" /><input
                value={query}
                type="search"
                aria-label="Search all Guru Success Center resources"
                autoComplete="off"
                onChange={(event) => { setQuery(event.target.value); setActiveResourceId(""); setVisibleCount(12); }}
                placeholder="Try: referral code, Stripe payout, PawReport, message notifications…"
                className="sgsc-search-input"
              /></div>
              <button type="submit" className="sgsc-search-button">
                Search
              </button>
            </form>

            <div className="sgsc-quick-row">
              {["Where is my referral code?", "How do I start a PawReport?", "How do payments work?", "How do I get more bookings?"].map((item) => (
                <button key={item} type="button" onClick={() => runSearch(item)} className="sgsc-quick-pill">
                  {item}
                </button>
              ))}
            </div>
            <p className="sgsc-people-link">Looking for a person? <Link href={query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search"}>Search public Guru profiles <ArrowRight size={14} aria-hidden="true" /></Link></p>
          </div>

          <div className="sgsc-category-strip" aria-label="Filter search">
            <div className="sgsc-filter-bar">
              <label>Topic <select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); setActiveResourceId(""); setVisibleCount(12); }}><option value="">All topics</option>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
              <label>Resource type <select value={typeFilter} onChange={event => { setTypeFilter(event.target.value as ResourceType | ""); setActiveResourceId(""); setVisibleCount(12); }}><option value="">All types</option>{(["guide", "tip", "policy", "form", "video", "tool", "page"] as const).map(type => <option key={type} value={type}>{getResourceTypeLabel(type)}</option>)}</select></label>
              <label>Search in <select value={sourceFilter} onChange={event => { setSourceFilter(event.target.value as ResourceSource | ""); setActiveResourceId(""); setVisibleCount(12); }}><option value="">All sources</option>{(["Guru library","Help Center","Dashboard tools","SitGuru pages"] as const).map(source => <option key={source}>{source}</option>)}</select></label>
              {isSearching ? <button type="button" className="sgsc-category-button" onClick={clearSearch}>Clear search</button> : null}
            </div>
            <p className="sgsc-library-status" role="status">{loadingResources ? "Loading published resources…" : `${resources.length} guides, tools and resources available`}</p>
          </div>
        </Card>

        {!isSearching ? <section className="sgsc-launch-section" aria-label="Quick dashboard shortcuts">
          <h2 className="sgsc-section-title">Your Guru workspace</h2>
          <p className="sgsc-section-copy">Jump straight into the tools you use every day.</p>
          <div className="sgsc-launchpad">
            {shortcutIds.map((id, index) => {
              const resource = dashboardResources.find(item => item.id === id);
              const Icon = shortcutIcons[id];
              return resource?.href ? <Link key={resource.id} href={resource.href} className={`sgsc-launch-tile sgsc-tile-${index}`}>
                <span className="sgsc-launch-icon"><Icon size={24} aria-hidden="true" /></span>
                <strong>{resource.title}</strong><span className="sgsc-launch-cta">Open dashboard <ArrowRight size={15} aria-hidden="true" /></span>
              </Link> : null;
            })}
          </div>
          <div className="sgsc-growth-path"><div><p className="sgsc-muted-label">YOUR GROWTH PATH</p><h3>Build trust. Get discovered. Deliver great care.</h3></div><div className="sgsc-growth-steps">{[["01","Complete your profile","profile"],["02","Set your availability","calendar"],["03","Share your referral code","referral code"],["04","Master PawReport Live","pawreport"]].map(([number,label,value]) => <button key={number} className="sgsc-growth-step" type="button" onClick={() => runSearch(value)}><span>{number}</span>{label}<ArrowRight size={14} aria-hidden="true" /></button>)}</div></div>
        </section> : null}

        {isSearching ? (
          <Card id="guru-search-results" className="sgsc-search-results">
            <div className="sgsc-card-header sgsc-card-header-row">
              <div><p className="sgsc-muted-label">Search results</p><h2 className="sgsc-section-title">{query.trim() ? `Results for “${query.trim()}”` : "Filtered resources"}</h2></div>
              <p className="sgsc-resource-count" role="status" aria-live="polite">{filteredResources.length} {filteredResources.length === 1 ? "result" : "results"}</p>
            </div>
            {filteredResources.length ? <div className="sgsc-list">
              {filteredResources.slice(0, visibleCount).map(resource => (
                <article key={resource.id} className="sgsc-list-item">
                  <div><div className="sgsc-resource-meta"><span>{resource.category}</span><span>{getResourceTypeLabel(resource.type)}</span></div>
                    <h3 className="sgsc-list-title">{resource.title}</h3><p className="sgsc-list-copy">{resource.description}</p><p className="sgsc-result-source">{getSource(resource)}{resource.source === "Help Center" ? ` · ${resource.tags[0]}` : ""}</p>
                  </div>
                  <ResourceAction resource={resource} onOpen={openResource} />
                </article>
              ))}
            </div> : <div className="sgsc-empty-state"><strong>No matching resources yet.</strong><p>Try a shorter phrase, a related topic, or remove filters.</p><div className="sgsc-quick-row">{["referral code","payments","PawReport","account settings"].map(value => <button className="sgsc-category-button" type="button" key={value} onClick={() => runSearch(value)}>{value}</button>)}</div><p>Still need help? <Link href="/contact">Contact SitGuru support</Link> or visit the <Link href="/help">Help Center</Link>.</p></div>}
            {filteredResources.length > visibleCount ? <button type="button" className="sgsc-more-button" onClick={() => setVisibleCount(current => current + 12)}>Show more results · {filteredResources.length - visibleCount} remaining</button> : null}
            {query.trim() ? <div className="sgsc-directory-callout"><div><strong>Search people instead</strong><p>Find publicly listed Gurus by name, service or location. Private member accounts are not included.</p></div><Link href={`/search?q=${encodeURIComponent(query.trim())}`} className="sgsc-open-link">Search public Gurus <ArrowRight size={15} aria-hidden="true" /></Link></div> : null}
          </Card>
        ) : <div id="guru-search-results" />}
        {activeResource ? <Card id="guru-resource-detail" className="sgsc-detail-card"><button type="button" className="sgsc-category-button" onClick={() => setActiveResourceId("")}>Close resource</button><ResourceDetail key={activeResource.id} resource={activeResource} /></Card> : null}

        {!isSearching ? <Card className="sgsc-pawreport-card">
          <div className="sgsc-pawreport-hero">
            <div>
              <p className="sgsc-pawreport-kicker">Signature SitGuru Feature</p>
              <div role="heading" aria-level={2} className="sgsc-pawreport-title">
                PawReport Live + Live Walk Tracking
              </div>
              <p className="sgsc-pawreport-copy">
                PawReport Live is the Guru care dashboard. It helps Gurus start booking updates, track walks when walking is part of the service, add photos and care notes, and give Pet Parents a clear view from their dashboard.
              </p>
            </div>
            <div className="sgsc-pawreport-badge">🐾 Live Care Ready</div>
          </div>

          <div className="sgsc-pawreport-layout">
            <div className="sgsc-pawreport-panel">
              <p className="sgsc-muted-label">How Gurus use it</p>
              <div className="sgsc-pawreport-steps">
                {[
                  ["1", "Open the booking", "Go to Bookings & PawReports, select the booking, and review care instructions."],
                  ["2", "Start PawReport Live", "Start it when care begins so the Pet Parent sees the visit is active."],
                  ["3", "Track walks when included", "Use Start Walk, Pause, Resume, and End Walk when walking is part of the service."],
                  ["4", "Add real care updates", "Log photos, pee, poop, food, water, medication, mood, play, and care notes as needed."],
                  ["5", "Complete the summary", "End with a warm final note so the PawReport is saved to booking history."],
                ].map(([number, title, copy]) => (
                  <div key={title} className="sgsc-pawreport-step">
                    <span>{number}</span>
                    <div>
                      <strong>{title}</strong>
                      <p>{copy}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sgsc-pawreport-panel sgsc-pawreport-panel-soft">
              <p className="sgsc-muted-label">Five-star live care checklist</p>
              <div className="sgsc-pawreport-checks">
                {[
                  "Start PawReport Live when care begins",
                  "Allow location access before starting a live walk",
                  "Use Start Walk and End Walk for walk distance and duration",
                  "Upload at least one clear photo when appropriate",
                  "Record potty, food, water, medication, mood, or play updates when relevant",
                  "Write a specific final note with the pet's name and how the visit went",
                ].map((item) => (
                  <div key={item} className="sgsc-pawreport-check">
                    <span>✓</span>
                    <p>{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="sgsc-pawreport-panel sgsc-pawreport-example">
              <p className="sgsc-muted-label">Example final note</p>
              <p>
                Scout had a great visit today. We completed a 22-minute walk, he went pee, drank fresh water, and enjoyed some playtime afterward. He seemed happy, comfortable, and relaxed when I left. I saved the photos and walk summary here.
              </p>
            </div>
          </div>
        </Card> : null}

        {!isSearching ? <div className="sgsc-grid">
          <div className="sgsc-main-column">
            <Card>
              <div className="sgsc-card-header">
                <div>
                  <p className="sgsc-muted-label">Featured</p>
                  <div role="heading" aria-level={2} className="sgsc-section-title">
                    Start here to grow your Guru business
                  </div>
                  <p className="sgsc-section-copy">
                    These are the highest-impact areas for better care, stronger trust, more bookings, and better earnings.
                  </p>
                </div>
              </div>

              <div className="sgsc-feature-grid">
                {featuredResources.map((resource) => (
                  <button key={resource.id} type="button" onClick={() => openResource(resource)} className="sgsc-resource-card">
                    <div className="sgsc-resource-meta">
                      <span>{resource.category}</span>
                      <span>{getResourceTypeLabel(resource.type)}</span>
                    </div>
                    <div role="heading" aria-level={3} className="sgsc-resource-title">
                      {resource.title}
                    </div>
                    <p className="sgsc-resource-copy">{resource.description}</p>
                    <div className="sgsc-tag-row">
                      {resource.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="sgsc-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </Card>

            <Card>
              <div className="sgsc-card-header sgsc-card-header-row">
                <div>
                  <p className="sgsc-muted-label">Complete Resource Library</p>
                  <div role="heading" aria-level={2} className="sgsc-section-title">
                    Browse all guides, tools and Help Center articles
                  </div>
                </div>
                <p className="sgsc-resource-count">{loadingResources ? "Loading..." : `${filteredResources.length} resources`}</p>
              </div>

              <div className="sgsc-list">
                {filteredResources.length > 0 ? (
                  filteredResources.slice(0, visibleCount).map((resource) => (
                    <article key={resource.id} className="sgsc-list-item">
                      <div>
                        <div className="sgsc-resource-meta">
                          <span>{resource.category}</span>
                          <span>{getResourceTypeLabel(resource.type)}</span>
                        </div>
                        <div role="heading" aria-level={3} className="sgsc-list-title">
                          {resource.title}
                        </div>
                        <p className="sgsc-list-copy">{resource.description}</p>
                        <p className="sgsc-result-source">{getSource(resource)}{resource.source === "Help Center" ? ` · ${resource.tags[0]}` : ""}</p>
                      </div>

                      <ResourceAction resource={resource} onOpen={openResource} />
                    </article>
                  ))
                ) : (
                  <div className="sgsc-empty-state">No exact resource match yet. This is a good topic to add to the Guru Success Center library.</div>
                )}
              </div>
              {filteredResources.length > visibleCount ? <button type="button" className="sgsc-more-button" onClick={() => setVisibleCount(current => current + 12)}>Show more resources · {filteredResources.length - visibleCount} remaining</button> : null}
            </Card>


          </div>

          <aside className="sgsc-sidebar">
            <Card>
              <p className="sgsc-muted-label">Training Library</p>
              <div role="heading" aria-level={2} className="sgsc-section-title">
                Guru Training Videos
              </div>
              <p className="sgsc-section-copy">
                Explore published training videos or continue your learning in Guru University.
              </p>
              <Link href="/guru/dashboard/university" className="sgsc-video-link">Open Guru University <ArrowRight size={14} aria-hidden="true" /></Link>

              <div className="sgsc-video-list">
                {videoResources.length === 0 ? <p className="sgsc-empty-state">New videos will appear here when published. <Link href="/guru/dashboard/university">Open Guru University</Link>.</p> : null}
                {videoResources.map((resource) => (
                  <article key={resource.id} className="sgsc-video-card">
                    <div className="sgsc-video-thumb" style={safeResourceUrl(resource.thumbnailUrl) ? { backgroundImage: `url("${safeResourceUrl(resource.thumbnailUrl)}")` } : undefined}>
                      {resource.thumbnailUrl ? "" : "Video Thumbnail"}
                    </div>
                    <div className="sgsc-video-body">
                      <div role="heading" aria-level={3} className="sgsc-video-title">
                        {resource.title}
                      </div>
                      <p className="sgsc-video-copy">{resource.videoUrl ? "Training video available" : resource.description}</p>
                      {safeResourceUrl(resource.videoUrl) ? (
                        <a href={safeResourceUrl(resource.videoUrl)} target="_blank" rel="noreferrer" className="sgsc-video-link">
                          Watch video
                        </a>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </Card>

            <Card>
              <p className="sgsc-muted-label">Popular Questions</p>
              <div role="heading" aria-level={2} className="sgsc-section-title">
                Quick help
              </div>
              <div className="sgsc-question-list">
                {quickSearches.map((item) => (
                  <button key={item} type="button" onClick={() => runSearch(item)} className="sgsc-question-button">
                    {item}
                  </button>
                ))}
              </div>
            </Card>
          </aside>
        </div> : null}
      </section>

      <style jsx global>{`
        .sgsc-page {
          min-height: 100vh;
          background: #f8fafc;
          color: #0f172a;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        .sgsc-page *,
        .sgsc-page *::before,
        .sgsc-page *::after {
          box-sizing: border-box;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .sgsc-shell {
          width: min(100%, 1280px);
          margin: 0 auto;
          padding: 28px 20px 48px;
        }

        .sgsc-topbar,
        .sgsc-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 28px;
          box-shadow: 0 14px 34px rgba(15, 23, 42, 0.06);
        }

        .sgsc-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 26px;
          margin-bottom: 18px;
        }

        .sgsc-notice {
          margin-bottom: 18px;
          border: 1px solid #fed7aa;
          border-radius: 20px;
          background: #fff7ed;
          color: #9a3412;
          padding: 14px 16px;
          font-size: 14px;
          font-weight: 750;
        }

        .sgsc-eyebrow,
        .sgsc-muted-label,
        .sgsc-hero-kicker,
        .sgsc-answer-label {
          margin: 0;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.02em;
        }

        .sgsc-eyebrow,
        .sgsc-muted-label {
          color: #059669;
        }

        .sgsc-page-title {
          margin-top: 8px;
          color: #0f172a;
          font-size: clamp(32px, 4vw, 48px);
          line-height: 0.98;
          font-weight: 800;
          letter-spacing: -0.045em;
        }

        .sgsc-page-copy,
        .sgsc-section-copy,
        .sgsc-resource-copy,
        .sgsc-list-copy,
        .sgsc-video-copy,
        .sgsc-answer-text,
        .sgsc-detail-copy {
          color: #475569;
          line-height: 1.65;
        }

        .sgsc-page-copy {
          max-width: 820px;
          margin: 12px 0 0;
          font-size: 16px;
        }

        .sgsc-back-link,
        .sgsc-open-link,
        .sgsc-video-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          border-radius: 999px;
          padding: 12px 18px;
          font-size: 14px;
          font-weight: 800;
          text-decoration: none;
        }

        .sgsc-back-link {
          border: 1px solid #cbd5e1;
          color: #334155;
          background: #ffffff;
        }

        .sgsc-back-link:hover {
          background: #f8fafc;
        }

        .sgsc-card {
          padding: 24px;
        }

        .sgsc-hero-card {
          overflow: hidden;
          padding: 0;
          margin-bottom: 22px;
        }

        .sgsc-hero {
          padding: 34px;
          background: radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.24), transparent 32%), linear-gradient(135deg, #059669 0%, #10b981 48%, #0ea5e9 100%);
        }

        .sgsc-hero-kicker,
        .sgsc-hero-title,
        .sgsc-hero-copy {
          color: #ffffff;
        }

        .sgsc-hero-title {
          max-width: 860px;
          margin-top: 10px;
          font-size: clamp(34px, 5vw, 58px);
          line-height: 0.98;
          font-weight: 820;
          letter-spacing: -0.055em;
        }

        .sgsc-hero-copy {
          max-width: 820px;
          margin: 18px 0 0;
          font-size: 17px;
          line-height: 1.55;
        }

        .sgsc-search-form {
          display: flex;
          gap: 10px;
          margin-top: 26px;
          padding: 10px;
          background: #ffffff;
          border-radius: 24px;
          box-shadow: 0 18px 45px rgba(15, 23, 42, 0.18);
        }

        .sgsc-search-input {
          width: 100%;
          min-height: 56px;
          border: 1px solid #e2e8f0;
          border-radius: 18px;
          padding: 0 18px;
          background: #ffffff;
          color: #0f172a !important;
          caret-color: #0f172a;
          font-size: 16px;
          font-weight: 650;
          outline: none;
        }

        .sgsc-search-input::placeholder {
          color: #64748b !important;
        }

        .sgsc-search-input:focus {
          border-color: #10b981;
          box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.14);
        }

        .sgsc-search-button {
          min-width: 118px;
          border: 0;
          border-radius: 18px;
          background: #0f172a;
          color: #ffffff;
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
        }

        .sgsc-search-button:hover {
          background: #020617;
        }

        .sgsc-quick-row,
        .sgsc-category-strip,
        .sgsc-tag-row,
        .sgsc-next-steps {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .sgsc-quick-row {
          margin-top: 18px;
        }

        .sgsc-quick-pill {
          border: 1px solid rgba(255, 255, 255, 0.36);
          background: rgba(255, 255, 255, 0.18);
          color: #ffffff;
          border-radius: 999px;
          padding: 10px 14px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .sgsc-quick-pill:hover {
          background: rgba(255, 255, 255, 0.28);
        }

        .sgsc-category-strip {
          padding: 18px 22px;
          background: #ffffff;
          border-bottom: 1px solid #e2e8f0;
        }

        .sgsc-category-button {
          border: 1px solid #dbeafe;
          background: #eff6ff;
          color: #1e3a8a;
          border-radius: 999px;
          padding: 9px 13px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .sgsc-category-button:hover {
          border-color: #10b981;
          background: #ecfdf5;
          color: #047857;
        }

        .sgsc-answer-wrap {
          padding: 26px;
          background: #ffffff;
        }

        .sgsc-result-title {
          margin-top: 6px;
          color: #0f172a;
          font-size: 26px;
          line-height: 1.1;
          font-weight: 800;
          letter-spacing: -0.035em;
        }

        .sgsc-answer-box {
          margin-top: 16px;
          padding: 20px;
          border: 1px solid #bbf7d0;
          border-radius: 24px;
          background: #ecfdf5;
        }

        .sgsc-answer-label {
          color: #047857;
        }

        .sgsc-answer-text {
          margin: 8px 0 0;
          color: #164e3b;
          font-size: 15px;
        }

        .sgsc-next-steps {
          margin-top: 14px;
        }

        .sgsc-next-step {
          display: inline-flex;
          border-radius: 999px;
          background: #ffffff;
          color: #047857;
          padding: 8px 12px;
          font-size: 12px;
          font-weight: 800;
        }

        .sgsc-pawreport-card {
          overflow: hidden;
          padding: 0;
          margin-bottom: 22px;
          border-color: #bbf7d0;
        }

        .sgsc-pawreport-hero {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          padding: 28px;
          background: linear-gradient(135deg, #ecfdf5 0%, #ffffff 54%, #eff6ff 100%);
          border-bottom: 1px solid #d1fae5;
        }

        .sgsc-pawreport-kicker {
          margin: 0;
          color: #047857;
          font-size: 12px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.14em;
        }

        .sgsc-pawreport-title {
          margin-top: 8px;
          color: #0f172a;
          font-size: clamp(28px, 3.3vw, 42px);
          line-height: 1.02;
          font-weight: 850;
          letter-spacing: -0.045em;
        }

        .sgsc-pawreport-copy {
          max-width: 820px;
          margin: 12px 0 0;
          color: #475569;
          font-size: 16px;
          line-height: 1.65;
          font-weight: 650;
        }

        .sgsc-pawreport-badge {
          flex: 0 0 auto;
          border: 1px solid #86efac;
          border-radius: 999px;
          background: #ffffff;
          color: #047857;
          padding: 11px 14px;
          font-size: 13px;
          font-weight: 900;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.07);
        }

        .sgsc-pawreport-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
          gap: 18px;
          padding: 24px;
        }

        .sgsc-pawreport-panel {
          border: 1px solid #e2e8f0;
          border-radius: 24px;
          background: #f8fafc;
          padding: 20px;
        }

        .sgsc-pawreport-panel-soft {
          background: #f0fdf4;
          border-color: #bbf7d0;
        }

        .sgsc-pawreport-example {
          grid-column: 1 / -1;
          background: #ffffff;
        }

        .sgsc-pawreport-example p:last-child {
          margin: 10px 0 0;
          color: #334155;
          font-size: 15px;
          line-height: 1.7;
          font-weight: 700;
        }

        .sgsc-pawreport-steps,
        .sgsc-pawreport-checks {
          display: grid;
          gap: 12px;
          margin-top: 14px;
        }

        .sgsc-pawreport-step,
        .sgsc-pawreport-check {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          border-radius: 18px;
          background: #ffffff;
          padding: 14px;
          border: 1px solid #e2e8f0;
        }

        .sgsc-pawreport-step > span,
        .sgsc-pawreport-check span {
          display: inline-flex;
          width: 30px;
          height: 30px;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: #059669;
          color: #ffffff;
          font-size: 13px;
          font-weight: 900;
          flex: 0 0 auto;
        }

        .sgsc-pawreport-check span {
          width: 24px;
          height: 24px;
          background: #dcfce7;
          color: #047857;
        }

        .sgsc-pawreport-step strong {
          display: block;
          color: #0f172a;
          font-size: 15px;
        }

        .sgsc-pawreport-step p,
        .sgsc-pawreport-check p {
          margin: 4px 0 0;
          color: #475569;
          font-size: 14px;
          line-height: 1.5;
          font-weight: 650;
        }

        .sgsc-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.65fr);
          gap: 22px;
          align-items: start;
        }

        .sgsc-main-column,
        .sgsc-sidebar {
          display: grid;
          gap: 22px;
        }

        .sgsc-card-header {
          margin-bottom: 20px;
        }

        .sgsc-card-header-row {
          display: flex;
          justify-content: space-between;
          gap: 18px;
          align-items: flex-end;
        }

        .sgsc-section-title {
          margin-top: 8px;
          color: #0f172a;
          font-size: 25px;
          line-height: 1.12;
          font-weight: 820;
          letter-spacing: -0.035em;
        }

        .sgsc-section-copy {
          margin: 9px 0 0;
          font-size: 15px;
        }

        .sgsc-feature-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .sgsc-resource-card,
        .sgsc-list-item,
        .sgsc-video-card,
        .sgsc-question-button,
        .sgsc-empty-state {
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          border-radius: 24px;
        }

        .sgsc-resource-card {
          width: 100%;
          padding: 18px;
          text-align: left;
          cursor: pointer;
        }

        .sgsc-resource-card:hover,
        .sgsc-list-item:hover {
          border-color: #10b981;
          background: #f0fdf4;
        }

        .sgsc-resource-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .sgsc-resource-meta span {
          display: inline-flex;
          border-radius: 999px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          color: #475569;
          padding: 7px 10px;
          font-size: 12px;
          font-weight: 800;
        }

        .sgsc-resource-title,
        .sgsc-list-title,
        .sgsc-video-title {
          color: #0f172a;
          font-weight: 820;
          letter-spacing: -0.025em;
        }

        .sgsc-resource-title {
          margin-top: 16px;
          font-size: 21px;
          line-height: 1.15;
        }

        .sgsc-resource-copy {
          margin: 10px 0 0;
          font-size: 14px;
        }

        .sgsc-tag-row {
          margin-top: 14px;
        }

        .sgsc-tag {
          display: inline-flex;
          border-radius: 999px;
          background: #ffffff;
          color: #64748b;
          padding: 7px 10px;
          font-size: 12px;
          font-weight: 750;
        }

        .sgsc-resource-count {
          margin: 0;
          color: #64748b;
          font-size: 14px;
          font-weight: 800;
        }

        .sgsc-list,
        .sgsc-video-list,
        .sgsc-question-list {
          display: grid;
          gap: 14px;
        }

        .sgsc-list-item {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          padding: 18px;
        }

        .sgsc-list-title {
          margin-top: 13px;
          font-size: 20px;
          line-height: 1.15;
        }

        .sgsc-list-copy {
          margin: 8px 0 0;
          font-size: 14px;
        }

        .sgsc-open-link {
          align-self: flex-start;
          border: 0;
          background: #059669;
          color: #ffffff;
          cursor: pointer;
        }

        .sgsc-empty-state {
          padding: 20px;
          color: #64748b;
          font-size: 14px;
          line-height: 1.6;
        }

        .sgsc-detail-card {
          scroll-margin-top: 18px;
        }

        .sgsc-detail-intro {
          display: flex;
          justify-content: space-between;
          gap: 18px;
          align-items: flex-start;
          padding-bottom: 18px;
          border-bottom: 1px solid #e2e8f0;
        }

        .sgsc-detail-title {
          margin-top: 8px;
          color: #0f172a;
          font-size: clamp(26px, 3.2vw, 38px);
          line-height: 1.05;
          font-weight: 850;
          letter-spacing: -0.045em;
        }

        .sgsc-detail-copy {
          max-width: 820px;
          margin: 12px 0 0;
          font-size: 15px;
          font-weight: 650;
        }

        .sgsc-read-time {
          white-space: nowrap;
          border: 1px solid #d1fae5;
          border-radius: 999px;
          background: #ecfdf5;
          color: #047857;
          padding: 10px 13px;
          font-size: 12px;
          font-weight: 900;
        }

        .sgsc-detail-sections {
          display: grid;
          gap: 16px;
          margin-top: 20px;
        }

        .sgsc-detail-section {
          border: 1px solid #e2e8f0;
          border-radius: 22px;
          background: #f8fafc;
          padding: 18px;
        }

        .sgsc-detail-section-title,
        .sgsc-detail-panel-title {
          color: #0f172a;
          font-size: 18px;
          line-height: 1.2;
          font-weight: 850;
          letter-spacing: -0.025em;
        }

        .sgsc-detail-section p,
        .sgsc-script-box p:last-child,
        .sgsc-tip-list p {
          margin: 9px 0 0;
          color: #475569;
          font-size: 14px;
          line-height: 1.65;
          font-weight: 650;
        }

        .sgsc-detail-section ul {
          margin: 12px 0 0;
          padding-left: 20px;
          color: #334155;
          font-size: 14px;
          line-height: 1.7;
          font-weight: 650;
        }

        .sgsc-detail-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-top: 18px;
        }

        .sgsc-detail-panel,
        .sgsc-script-box {
          border: 1px solid #e2e8f0;
          border-radius: 22px;
          background: #ffffff;
          padding: 18px;
        }

        .sgsc-detail-panel-soft {
          background: #eff6ff;
          border-color: #bfdbfe;
        }

        .sgsc-check-list {
          display: grid;
          gap: 10px;
          margin-top: 14px;
        }

        .sgsc-check-item {
          display: flex;
          gap: 10px;
          align-items: flex-start;
          border-radius: 16px;
          background: #f8fafc;
          padding: 11px;
        }

        .sgsc-check-item span {
          display: inline-flex;
          width: 23px;
          height: 23px;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: #dcfce7;
          color: #047857;
          font-size: 12px;
          font-weight: 900;
          flex: 0 0 auto;
        }

        .sgsc-check-item p {
          margin: 2px 0 0;
          color: #334155;
          font-size: 14px;
          line-height: 1.45;
          font-weight: 700;
        }

        .sgsc-script-box {
          margin-top: 18px;
          background: #ecfdf5;
          border-color: #bbf7d0;
        }

        .sgsc-video-list,
        .sgsc-question-list {
          margin-top: 18px;
        }

        .sgsc-video-card {
          overflow: hidden;
        }

        .sgsc-video-thumb {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 128px;
          background-color: #0f172a;
          background-size: cover;
          background-position: center;
          color: #ffffff;
          font-size: 13px;
          font-weight: 800;
        }

        .sgsc-video-body {
          padding: 15px;
          background: #f8fafc;
        }

        .sgsc-video-title {
          font-size: 16px;
          line-height: 1.25;
        }

        .sgsc-video-copy {
          margin: 5px 0 0;
          font-size: 13px;
        }

        .sgsc-video-link {
          margin-top: 12px;
          background: #059669;
          color: #ffffff;
          padding: 9px 13px;
          font-size: 13px;
        }

        .sgsc-question-button {
          width: 100%;
          padding: 14px 15px;
          text-align: left;
          color: #0f172a;
          font-size: 14px;
          line-height: 1.3;
          font-weight: 800;
          cursor: pointer;
        }

        .sgsc-question-button:hover {
          border-color: #10b981;
          background: #ecfdf5;
          color: #047857;
        }

        .sgsc-people-link {display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:17px 0 0;font-size:13px;color:#fff}
        .sgsc-people-link a {display:inline-flex;gap:5px;align-items:center;color:#fff;text-decoration:underline;font-weight:800}
        .sgsc-directory-callout {display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;padding:18px;margin-top:20px;border:1px solid #bfdbfe;border-radius:18px;background:#eff6ff;color:#1e3a8a}
        .sgsc-directory-callout p {margin:5px 0 0;font-size:13px;color:#334155}
        .sgsc-more-button {display:block;margin:18px auto 0;padding:12px 18px;border:1px solid #a7f3d0;border-radius:14px;background:#ecfdf5;color:#047857;font-weight:800;cursor:pointer}
        .sgsc-more-button:hover {background:#d1fae5}
        .sgsc-input-wrap {position:relative;display:flex;align-items:center;flex:1;min-width:0}
        .sgsc-input-wrap .sgsc-search-input {width:100%;padding-left:52px}
        .sgsc-input-icon {position:absolute;left:18px;color:#047857;pointer-events:none}
        .sgsc-launch-section {margin:24px 0}
        .sgsc-launch-icon {display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:13px;background:#ffffffaa}
        .sgsc-launch-cta,.sgsc-open-link,.sgsc-video-link {display:inline-flex;align-items:center;gap:8px}
        .sgsc-result-source {font-size:12px;color:#475569;font-weight:700;margin:8px 0 0}
        .sgsc-growth-path {border:1px solid #c7e4d7;border-radius:24px;padding:20px;background:linear-gradient(110deg,#ecfdf5,#f0fdfa);display:grid;gap:15px}
        .sgsc-growth-path h3 {font-size:19px;color:#164e3b;margin:5px 0 0;line-height:1.35}
        .sgsc-growth-steps {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
        .sgsc-growth-step {display:flex;align-items:center;gap:8px;border:1px solid #bbd8ca;background:#fff;border-radius:14px;color:#164e3b;padding:12px;font-weight:700;font-size:13px;text-align:left;cursor:pointer;min-width:0}
        .sgsc-growth-step span {font-size:11px;color:#047857;font-weight:900;flex-shrink:0}
        .sgsc-growth-step svg {margin-left:auto;flex-shrink:0}
        .sgsc-growth-step:hover {border-color:#059669;background:#f0fdf4}
        @media(max-width:760px){.sgsc-growth-steps{grid-template-columns:repeat(2,minmax(0,1fr))}.sgsc-input-wrap{width:100%}}
        .sgsc-launchpad { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; margin:20px 0 26px; }
        .sgsc-launch-tile { display:flex; flex-direction:column; gap:8px; min-width:0; padding:18px; border-radius:20px; border:1px solid #d5e8de; text-decoration:none; color:#173e32; background:#ecfdf5; transition:transform .18s, box-shadow .18s; }
        .sgsc-launch-tile:hover { transform:translateY(-2px); box-shadow:0 8px 24px #0f172a18; }
        .sgsc-tile-1,.sgsc-tile-4 {background:#fff7ed;color:#813b0c;border-color:#fed7aa}
        .sgsc-tile-2,.sgsc-tile-5 {background:#eff6ff;color:#1e40af;border-color:#bfdbfe}
        .sgsc-tile-3 {background:#f5f3ff;color:#5b21b6;border-color:#ddd6fe}
        .sgsc-launch-tile strong {font-size:17px;line-height:1.35;overflow-wrap:anywhere}
        .sgsc-launch-cta {font-size:13px;font-weight:700;margin-top:auto}
        .sgsc-filter-bar {display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;width:100%}
        .sgsc-filter-bar label {display:grid;gap:5px;flex:1;min-width:140px;font-size:12px;font-weight:800;color:#334155}
        .sgsc-filter-bar select {min-width:0;width:100%;border:1px solid #cbd5e1;border-radius:12px;background:white;color:#0f172a;padding:10px;font-size:14px}
        .sgsc-library-status {margin:8px 0 0;color:#475569;font-size:13px;font-weight:650}
        .sgsc-search-results {scroll-margin-top:20px;margin:20px 0}
        .sgsc-detail-card {margin:20px 0}
        .sgsc-detail-actions {display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}
        .sgsc-open-link {display:inline-flex;align-items:center;justify-content:center;text-decoration:none;white-space:nowrap}
        .sgsc-page :is(button,a,input,select):focus-visible {outline:3px solid #2563eb;outline-offset:3px}
        .sgsc-list-item > div:first-child {min-width:0;overflow-wrap:anywhere}
        .sgsc-search-input {min-width:0}
        .sgsc-empty-state a {color:#047857;text-decoration:underline;font-weight:700}
        @media(max-width:760px) {.sgsc-launchpad {grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sgsc-launch-tile{padding:14px}.sgsc-launch-tile strong{font-size:15px}.sgsc-filter-bar label{min-width:130px}.sgsc-list-item .sgsc-open-link{white-space:normal}}
        @media (prefers-reduced-motion:reduce){.sgsc-launch-tile{transition:none}.sgsc-launch-tile:hover{transform:none}}
        @media (max-width: 1024px) {
          .sgsc-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 760px) {
          .sgsc-shell {
            padding: 18px 14px 38px;
          }

          .sgsc-topbar,
          .sgsc-pawreport-hero,
          .sgsc-detail-intro {
            flex-direction: column;
            align-items: stretch;
          }

          .sgsc-topbar {
            padding: 22px;
          }

          .sgsc-hero {
            padding: 26px 20px;
          }

          .sgsc-search-form,
          .sgsc-list-item,
          .sgsc-card-header-row {
            flex-direction: column;
            align-items: stretch;
          }

          .sgsc-search-button {
            min-height: 52px;
            width: 100%;
          }

          .sgsc-feature-grid,
          .sgsc-pawreport-layout,
          .sgsc-detail-grid {
            grid-template-columns: 1fr;
          }

          .sgsc-open-link,
          .sgsc-back-link,
          .sgsc-pawreport-badge,
          .sgsc-read-time {
            align-self: stretch;
            justify-content: center;
            text-align: center;
          }

          .sgsc-pawreport-hero {
            padding: 22px;
          }

          .sgsc-pawreport-layout {
            padding: 18px;
          }

          .sgsc-pawreport-example {
            grid-column: auto;
          }
        }
      `}</style>
    </main>
  );
}
