export type HomepageEpisode = {
  id: string;
  title: string;
  show: string;
  image: string | null;
  duration: number | null;
  player: string | null;
  href: string;
  sponsored: boolean;
  featured: boolean;
  newEpisode: boolean;
  coachT: boolean;
};
export function isCoachTShow(show: string | null | undefined) {
  const normalized=(show || "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  return /^(women achieving victory|coach t|tanikwa matthews)( |$)/.test(normalized);
}
export function isNewEpisode(published: string | null | undefined, now=Date.now()) {
  if (!published) return false;
  const age=now-Date.parse(published);
  return Number.isFinite(age) && age>=0 && age<72*60*60*1000;
}
export function orderHomepageEpisodes(episodes: HomepageEpisode[]) {
  return [...episodes].sort((a,b)=>Number(b.coachT)-Number(a.coachT)||Number(b.featured)-Number(a.featured)||Number(b.newEpisode)-Number(a.newEpisode));
}
