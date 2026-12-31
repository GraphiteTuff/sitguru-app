/** Public corporate identity. Keep all audience-specific guidance anchored to this source. */
export const SITGURU_IDENTITY = {
  brandPromise: "One marketplace. One community. Everything pet care.",
  tagline: "Built on Trust. Driven by Community.",
  vision: "To become the nation's most trusted and inclusive pet care community, uniting Pet Parents, independent professionals, entrepreneurs and industry partners through one comprehensive marketplace built on trust, transparency and meaningful relationships.",
  mission: "To simplify pet care, empower independent entrepreneurs and strengthen local communities by building trusted connections, removing barriers to business ownership, and delivering transparent technology, education and community-driven support.",
  valueProposition: "SitGuru brings a saturated and fragmented pet care industry together through a free-to-join, trust-centered marketplace where Pet Parents can discover local care, independent businesses can grow without sacrificing their identity or independence, and the entire pet care community can connect, collaborate and thrive.",
} as const;

export const TRUST_FRAMEWORK = [
  { id: "transparency", letter: "T", title: "Transparency", description: "We communicate openly, honestly and clearly in everything we do.", question: "Are we being transparent?" },
  { id: "relationships", letter: "R", title: "Relationships", description: "We build meaningful, lasting connections that deliver mutual value.", question: "Does this strengthen relationships?" },
  { id: "community", letter: "U", title: "Unified Community", description: "We foster inclusion, collaboration and opportunity across the pet care industry.", question: "Does this benefit our community?" },
  { id: "stewardship", letter: "S", title: "Safety & Stewardship", description: "We act responsibly, protect those we serve and prioritize the well-being of pets.", question: "Are we acting safely and responsibly?" },
  { id: "technology", letter: "T", title: "Technology with Integrity", description: "We innovate responsibly to empower people and strengthen human relationships.", question: "Are we using technology with integrity?" },
] as const;

export const CORE_VALUES = [
  { title: "Trust & Transparency", description: "Earn trust through honest communication, accountability and clarity." },
  { title: "Community First", description: "Prioritize collaboration and meaningful local relationships over competition." },
  { title: "Entrepreneurial Empowerment", description: "Reduce barriers to starting and growing an independent pet care business." },
  { title: "Diversity & Inclusion", description: "Support women, minority and young entrepreneurs, and welcome people of every background." },
  { title: "Purposeful Innovation", description: "Use technology responsibly to support people and simplify pet care." },
  { title: "Education & Professional Growth", description: "Invest in learning, mentorship and continued professional development." },
  { title: "Accessibility & Independence", description: "Make opportunities accessible while respecting each provider's business identity and choices." },
  { title: "Pets at the Heart of Everything", description: "Put the well-being of pets, their families and caregivers at the center of our decisions." },
] as const;

export const TRUST_APPLICATIONS = {
  guru: [
    "Keep services, rates, availability and experience accurate.",
    "Build relationships through clear expectations and timely communication.",
    "Respect other providers and support local community connections.",
    "Follow agreed care instructions, safeguard pets, and promptly communicate concerns.",
    "Use messaging and care updates responsibly; protect client information.",
  ],
  parent: [
    "Share accurate pet care needs, routines and expectations.",
    "Discuss fit, services and rates directly with your Guru.",
    "Respect independent providers and support local relationships.",
    "Review experience and suitability before choosing care.",
    "Use communication and care updates responsibly; protect personal information.",
  ],
  intern: [
    "Verify claims and campaign results; distinguish evidence from assumptions.",
    "Personalize outreach, listen and follow through on commitments.",
    "Support inclusive campus and local growth; collaborate respectfully.",
    "Protect member information and obtain appropriate approvals before publishing.",
    "Use AI and analytics responsibly; document sources, limitations and handoffs.",
  ],
  ambassador: [
    "Describe SitGuru accurately; never promise bookings, earnings or guaranteed outcomes.",
    "Build genuine relationships and follow up respectfully.",
    "Welcome diverse businesses and Pet Parents into the community.",
    "Use approved outreach and protect member information.",
    "Share approved materials and track referrals honestly.",
  ],
  leadership: [
    "Communicate policies, fees and decisions clearly; never promise guaranteed bookings.",
    "Develop mutually beneficial partnerships and follow through on commitments.",
    "Remove unnecessary barriers and support inclusive local entrepreneurship.",
    "Respect privacy, animal welfare, consent and existing approval controls.",
    "Review technology for accessibility, data protection and responsible AI use.",
  ],
} as const;
export type TrustAudience = keyof typeof TRUST_APPLICATIONS;
