/** Recruitment categories are not shows, published episodes or playable media. */
export const PODCAST_RECRUITMENT_TOPICS = [
  {slug:"pet-wellness",label:"Pet Wellness",description:"Everyday wellbeing, enrichment and healthy routines."},
  {slug:"training-behavior",label:"Training & Behavior",description:"Positive training, behavior and better communication."},
  {slug:"inside-the-pack",label:"Inside the Pack",description:"Life with pets, community stories and behind-the-scenes care."},
  {slug:"vet-pet-health",label:"Vet & Health Tips",description:"Preventive care, longevity and veterinarian Q&As."},
  {slug:"cat-life-care",label:"Cat Life & Care",description:"Feline behavior, enrichment and everyday care."},
  {slug:"pet-nutrition",label:"Pet Nutrition",description:"Food, treats, allergies and digestive health."},
  {slug:"rescue-adoption",label:"Rescue & Adoption",description:"Shelter stories, fostering and animal welfare."},
  {slug:"puppy-kitten-care",label:"Puppy & Kitten Care",description:"Early socialization, house-training and milestones."},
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
/** The first seven categories are the approved homepage invitations. */
export const HOMEPAGE_RECRUITMENT_TOPICS=PODCAST_RECRUITMENT_TOPICS.slice(0,7);

/** Match only explicit editorial metadata on an approved public episode.
 * No category is inferred from a creator's name or episode prose. */
export function resolvePodcastRecruitmentTopic(tags:readonly string[]|undefined,topicSlugs:readonly string[]|undefined):PodcastRecruitmentTopic["slug"]|null{
  for(const tag of tags||[]){
    if(!tag.startsWith("podcast-topic:"))continue;
    const topic=getPodcastRecruitmentTopic(tag.slice("podcast-topic:".length));
    if(topic)return topic.slug;
  }
  for(const slug of topicSlugs||[]){
    const topic=getPodcastRecruitmentTopic(slug);
    if(topic)return topic.slug;
  }
  return null;
}

type RailEntry<T> =
  | {kind:"founding"}
  | {kind:"episode";episode:T}
  | {kind:"topic";topic:PodcastRecruitmentTopic};

/** Keep the founding creator first and the seven invitations in approved order.
 * A matching public show replaces its own topic. Extra shows are appended,
 * rather than incorrectly consuming an unrelated creator invitation. */
export function buildHomepagePodcastRail<T extends {coachT:boolean;topicSlug?:PodcastRecruitmentTopic["slug"]|null}>(episodes:readonly T[]):RailEntry<T>[]{
  const used=new Set<number>();
  const rail:RailEntry<T>[]=[];
  const founder=episodes.findIndex(episode=>episode.coachT);
  if(founder===-1)rail.push({kind:"founding"});
  else{used.add(founder);rail.push({kind:"episode",episode:episodes[founder]});}
  for(const topic of HOMEPAGE_RECRUITMENT_TOPICS){
    const index=episodes.findIndex((episode,i)=>!used.has(i)&&!episode.coachT&&episode.topicSlug===topic.slug);
    if(index===-1)rail.push({kind:"topic",topic});
    else{used.add(index);rail.push({kind:"episode",episode:episodes[index]});}
  }
  episodes.forEach((episode,index)=>{if(!used.has(index))rail.push({kind:"episode",episode});});
  return rail;
}
