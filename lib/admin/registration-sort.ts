type RegistrationDate = string | null | undefined;

/** Keep original registration timestamps separate from activity and profile updates. */
export function firstValidRegistrationDate(...values: RegistrationDate[]): string | null {
  for (const value of values) {
    if (!value) continue;
    const timestamp = Date.parse(value);
    if (Number.isFinite(timestamp)) return new Date(timestamp).toISOString();
  }
  return null;
}

/** Newest first, including time of day; unknown dates always go last. */
export function compareRegistrationNewestFirst(a: RegistrationDate, b: RegistrationDate): number {
  const aTime = a ? Date.parse(a) : NaN;
  const bTime = b ? Date.parse(b) : NaN;
  if (!Number.isFinite(aTime)) return Number.isFinite(bTime) ? 1 : 0;
  if (!Number.isFinite(bTime)) return -1;
  return bTime - aTime;
}
