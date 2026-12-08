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
