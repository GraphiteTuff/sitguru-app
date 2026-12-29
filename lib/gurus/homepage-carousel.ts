import { normalizeUsState } from "../seo/us-locations";
import { hasGuruProfilePhoto } from "./profile-photo";
import { isRemovedGuruAccount } from "./removed-account";

/** Rotate eligible public Guru profiles once per homepage visit, not per render. */
export const HOMEPAGE_NEW_GURU_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

type HomepageGuru = {
  id: string | number;
  created_at?: string | null;
  state?: string | null;
  service_state?: string | null;
};

type HomepageGuruProfile = HomepageGuru & {
  is_active?: boolean | null;
  is_public?: boolean | null;
  profile_photo_url?: string | null;
  photo_url?: string | null;
  avatar_url?: string | null;
  image_url?: string | null;
};

export function isHomepageCarouselGuruEligible(guru: HomepageGuruProfile): boolean {
  return guru.is_active === true &&
    guru.is_public === true &&
    hasGuruProfilePhoto(guru) &&
    !isRemovedGuruAccount(guru);
}

function guruState(guru: HomepageGuru): string | null {
  return normalizeUsState(guru.service_state) || normalizeUsState(guru.state);
}

type RotationOptions<T> = {
  now?: number;
  random?: () => number;
  previousLeadId?: string | null;
  getEndingOrder?: (guru: T) => number;
};

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function rotateHomepageGurus<T extends HomepageGuru>(
  gurus: T[],
  {
    now = Date.now(),
    random = Math.random,
    previousLeadId,
    getEndingOrder = () => -1,
  }: RotationOptions<T> = {},
): T[] {
  const recent: T[] = [];
  const established: T[] = [];
  const ending: { guru: T; order: number }[] = [];
  const cutoff = now - HOMEPAGE_NEW_GURU_WINDOW_DAYS * DAY_MS;

  for (const guru of gurus) {
    const endingOrder = getEndingOrder(guru);
    if (endingOrder >= 0) {
      ending.push({ guru, order: endingOrder });
      continue;
    }
    // A profile update is not a new registration.
    const created = Date.parse(guru.created_at || "");
    if (created >= cutoff && created <= now) {
      recent.push(guru);
    } else {
      established.push(guru);
    }
  }

  const newcomers = shuffle(recent, random);
  const returning = shuffle(established, random);

  const rotation: T[] = [];
  const recentStates: string[] = [];

  function takeNext(pool: T[]) {
    if (!pool.length) return;

    // Avoid repeated lead cards across visits where another candidate exists.
    const candidates = pool.filter((guru) =>
      rotation.length > 0 ||
      pool.length === 1 ||
      String(guru.id) !== previousLeadId,
    );
    const available = candidates.length ? candidates : pool;

    // Prefer a different state from the previous three cards, then a state
    // different from the last card. Sparse or unknown locations still appear.
    const next =
      available.find((guru) => {
        const state = guruState(guru);
        return state !== null && !recentStates.includes(state);
      }) ||
      available.find((guru) => {
        const state = guruState(guru);
        return state !== null && state !== recentStates[recentStates.length - 1];
      }) ||
      available[0];

    pool.splice(pool.indexOf(next), 1);
    rotation.push(next);
    const state = guruState(next);
    if (state) {
      recentStates.push(state);
      if (recentStates.length > 3) recentStates.shift();
    }
  }

  // A newcomer always leads if available; every second slot gives established
  // members visibility and makes geographic variety possible even when recent
  // registrations are concentrated in one region.
  while (newcomers.length || returning.length) {
    takeNext(newcomers);
    takeNext(returning);
  }

  // Preserve explicitly configured end-of-carousel placement.
  ending.sort((a, b) => a.order - b.order);
  return [...rotation, ...ending.map(({ guru }) => guru)];
}
