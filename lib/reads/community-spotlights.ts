/** Editorial community spotlights; only approved, attributed stories belong here.
 * Add another entry to publish an additional story without changing the route or layout.
 * Do not add third-party images without documented permission for commercial reuse.
 */
export type CommunitySpotlight = {
  slug: string;
  name: string;
  title: string;
  category: string;
  organization: string;
  publishedOn: string;
  summary: string;
  paragraphs: readonly string[];
  companions?: readonly { name: string; description: string }[];
  sources: readonly { label: string; href: string }[];
  sourceNote: string;
};

export const COMMUNITY_SPOTLIGHTS: readonly CommunitySpotlight[] = [
  {
    slug: "camille-lasics",
    name: "Camille Lasics",
    title: "Raising service dogs, changing lives",
    category: "Students & service",
    organization: "Penn State · Roar for More",
    publishedOn: "December 18, 2026",
    summary: "Meet Camille Lasics, a Penn State animal science student helping future service dogs develop the skills and confidence to support people with disabilities.",
    paragraphs: [
      "For Camille Lasics, studying animal science at Penn State is only part of the journey. Since joining the Roar for More puppy-raising club as a first-year student, she has also devoted her time to helping prepare future service dogs through Susquehanna Service Dogs.",
      "Between classes and plans for veterinary school, Camille helps puppies practice everyday skills, experience new surroundings and grow into confident companions. Puppy raising has also given her a community of friends and opportunities to develop patience, communication and consistency.",
      "Her journey has included Mustang, who has become a working service dog; June, whom Camille adopted after a career change; and Ingrid, a young dog in training. Each path is a reminder that every dog has a unique role and that caring for animals can transform human lives, too.",
      "As she looks toward graduation in May 2027 and hopes to pursue veterinary school, SitGuru celebrates Camille and the volunteers who give their time to the next generation of service dogs. Their dedication shows what a difference compassion and commitment can make."
    ],
    companions: [
      { name: "Mustang", description: "Working service dog" },
      { name: "June", description: "Adopted companion" },
      { name: "Ingrid", description: "Service dog in training" }
    ],
    sources: [
      { label: "Penn State: More than puppy love — Preparing dogs for a purpose", href: "https://www.psu.edu/news/campus-life/story/more-puppy-love-preparing-dogs-purpose" },
      { label: "Penn State: Raising paws for a purpose", href: "https://www.psu.edu/news/campus-life/story/raising-paws-purpose" }
    ],
    sourceNote: "SitGuru's independent editorial tribute, based on Penn State's public December spotlight shared by Roar for More and the university's related coverage. This is not a sponsored feature or a SitGuru partnership."
  }
];

export function getSpotlight(slug: string) {
  return COMMUNITY_SPOTLIGHTS.find((story) => story.slug === slug);
}

export function spotlightHref(story: Pick<CommunitySpotlight, "slug">) {
  return "/reads/community-spotlight/" + encodeURIComponent(story.slug);
}

export function searchSpotlights(query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return COMMUNITY_SPOTLIGHTS.filter((story) => {
    const haystack = [story.name, story.title, story.category, story.organization, story.summary, ...story.paragraphs].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
