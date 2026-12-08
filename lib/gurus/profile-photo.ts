/**
 * Shared helpers for deciding whether a Guru has a real profile photo
 * suitable for public homepage / carousel surfaces.
 */

type PhotoSource = {
  profile_photo_url?: string | null;
  photo_url?: string | null;
  avatar_url?: string | null;
  image_url?: string | null;
};

const PLACEHOLDER_PHOTO_PATTERNS = [
  "sitguru-logo",
  "sitguru-admin-avatar",
  "sitguru-message-avatar",
  "/images/demo/",
  "placeholder",
];

function isPlaceholderGuruPhoto(url: string) {
  const lower = url.toLowerCase();
  return PLACEHOLDER_PHOTO_PATTERNS.some((pattern) => lower.includes(pattern));
}

/** First real (non-placeholder) photo URL on a Guru row, or null. */
export function getGuruProfilePhotoUrl(
  guru: PhotoSource | null | undefined,
): string | null {
  if (!guru) return null;

  const candidates = [
    guru.profile_photo_url,
    guru.photo_url,
    guru.avatar_url,
    guru.image_url,
  ];

  for (const candidate of candidates) {
    const photoUrl = String(candidate || "").trim();
    if (!photoUrl) continue;
    if (isPlaceholderGuruPhoto(photoUrl)) continue;
    return photoUrl;
  }

  return null;
}

/** True when the Guru has an uploaded/profile photo (not a site default). */
export function hasGuruProfilePhoto(
  guru: PhotoSource | null | undefined,
): boolean {
  return Boolean(getGuruProfilePhotoUrl(guru));
}

/** Dashboard-only photo resolution. Do not change the public Guru photo or
 * readiness checks when an account/sign-in identity supplies the portrait. */
type DashboardPhotoSource = PhotoSource & { picture?: string | null };

function normalizeDashboardPhoto(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url || isPlaceholderGuruPhoto(url)) return null;
  if (/default[-_](?:avatar|profile)|(?:avatar|profile)[-_]default|\/images\/paw[-_]?print\./i.test(url)) return null;
  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      return parsed.hostname ? url : null;
    } catch {
      return null;
    }
  }
  if (/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(url)) return url;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (/^[a-z0-9_][a-z0-9_./%-]*\.(?:png|jpe?g|webp|gif|avif)(?:\?[^\s]*)?$/i.test(url)) return "/" + url;
  return null;
}

/** Ordered, deduplicated real-photo candidates: Guru, account, then identity. */
export function getGuruDashboardPhotoUrls(
  guru?: DashboardPhotoSource | null,
  account?: DashboardPhotoSource | null,
  ...identitySources: Array<Record<string, unknown> | null | undefined>
): string[] {
  const candidates: unknown[] = [
    guru?.image_url,
    guru?.avatar_url,
    guru?.photo_url,
    guru?.profile_photo_url,
    guru?.picture,
    account?.profile_photo_url,
    account?.photo_url,
    account?.image_url,
    account?.avatar_url,
    account?.picture,
    ...identitySources.flatMap((identity) => [
      identity?.profile_photo_url,
      identity?.photo_url,
      identity?.image_url,
      identity?.avatar_url,
      identity?.picture,
      identity?.avatar,
    ]),
  ];
  const photos = candidates.map(normalizeDashboardPhoto).filter((url): url is string => Boolean(url));
  return [...new Set(photos)];
}
