/** Recruitment categories are not shows, published episodes or playable media. */
export const PODCAST_RECRUITMENT_TOPICS = [
  {slug:"pet-wellness",label:"Pet Wellness",description:"Everyday wellbeing, enrichment and healthy routines."},
  {slug:"training-behavior",label:"Training & Behavior",description:"Positive training, behavior and better communication."},
  {slug:"inside-the-pack",label:"Inside the Pack",description:"Life with pets, community stories and behind-the-scenes care."},
  {slug:"vet-pet-health",label:"Vet & Pet Health",description:"Preventive care, longevity and veterinarian Q&As."},
  {slug:"pet-nutrition",label:"Pet Nutrition",description:"Food, treats, allergies and digestive health."},
  {slug:"puppy-kitten-care",label:"Puppy & Kitten Care",description:"Early socialization, house-training and milestones."},
  {slug:"cat-life-care",label:"Cat Life & Care",description:"Feline behavior, enrichment and everyday care."},
  {slug:"rescue-adoption",label:"Rescue & Adoption",description:"Shelter stories, fostering and animal welfare."},
  {slug:"senior-pet-care",label:"Senior Pet Care",description:"Mobility, comfort and care for aging pets."},
  {slug:"pet-stories-humor",label:"Pet Stories & Humor",description:"Funny moments, personal stories and the human-animal bond."},
  {slug:"pet-travel-gear",label:"Pet Travel & Gear",description:"Pet-friendly adventures, enrichment and useful products."},
  {slug:"pet-loss-grief",label:"Pet Loss & Grief",description:"Compassionate conversations about remembrance and loss."},
  {slug:"pet-business-pros",label:"Pet Business & Pros",description:"Industry insights from pet care professionals."},
] as const;
export type PodcastRecruitmentTopic = typeof PODCAST_RECRUITMENT_TOPICS[number];
export function getPodcastRecruitmentTopic(value:unknown):PodcastRecruitmentTopic|undefined {
  return typeof value==="string"?PODCAST_RECRUITMENT_TOPICS.find(topic=>topic.slug===value):undefined;
}
export function podcastRecruitmentHref(topic:PodcastRecruitmentTopic){
  return "/reads/partner?type=podcast&topic="+encodeURIComponent(topic.slug);
}
/** Fill only the empty slots in the initial four-card rail. Real shows and the
 * founding creator always take priority; recruitment remains in the directory. */
export function homepageRecruitmentTopics(episodes:readonly {coachT:boolean}[],slots=4){
  const creatorCard=episodes.some(episode=>episode.coachT)?0:1;
  return PODCAST_RECRUITMENT_TOPICS.slice(0,Math.max(0,slots-episodes.length-creatorCard));
}
