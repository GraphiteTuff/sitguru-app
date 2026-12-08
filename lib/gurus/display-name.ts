/**
 * Display-only name formatting. Preserve intentional mixed case (McDonald,
 * O'Neill, SitGuru) and never rewrite the persisted identity or profile slug.
 */
export function formatDisplayName(value: string | null | undefined, fallback = "Guru"): string {
  const name = value?.trim() || fallback;
  const allCaps = name === name.toUpperCase() && name !== name.toLowerCase();
  return name.replace(/(^|[\s\-'’])(\p{L}[\p{L}\p{M}]*)/gu, (_match, separator: string, part: string) => {
    const word = allCaps ? part.toLowerCase() : part;
    return separator + word.replace(/^\p{L}/u, (initial) => initial.toUpperCase());
  });
}

/** Registration inputs use the same capitalization as public names. */
export function normalizeRegistrationName(value: unknown): string {
  if (typeof value !== "string") return "";
  return formatDisplayName(value.replace(/\s+/g, " "), "");
}

export function hasFirstAndLastName(value: unknown): boolean {
  const name = normalizeRegistrationName(value);
  const parts = name.split(/\s+/);
  return parts.length >= 2 &&
    parts.every((part) => /^\p{L}[\p{L}\p{M}'’.-]*$/u.test(part) && /\p{L}/u.test(part));
}

/**
 * Keep the preferred public name, but recover a missing surname from another
 * saved name for the same person. Never infer a surname from an email or slug.
 */
export function resolveGuruDisplayName(
  profile: { display_name?: unknown; full_name?: unknown; name?: unknown; first_name?: unknown; last_name?: unknown },
  fallback = "Guru",
  preferFullName = false,
): string {
  const first = typeof profile.first_name === "string" ? profile.first_name.trim() : "";
  const last = typeof profile.last_name === "string" ? profile.last_name.trim() : "";
  const combined = [first, last].filter(Boolean).join(" ");
  const ordered = preferFullName
    ? [profile.full_name, profile.display_name, profile.name, combined]
    : [profile.display_name, profile.full_name, profile.name, combined];
  const names = ordered.filter((name): name is string => typeof name === "string" && !!name.trim())
    .map((name) => name.trim());
  const preferred = names[0];
  if (!preferred) return fallback;
  if (!/\s/.test(preferred)) {
    const complete = names.find((name) => hasFirstAndLastName(name) &&
      name.split(/\s+/)[0].toLowerCase() === preferred.toLowerCase());
    if (complete) return formatDisplayName(complete, fallback);
  }
  return formatDisplayName(preferred, fallback);
}
