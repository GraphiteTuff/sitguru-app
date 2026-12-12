/** Human-readable account codes; never derive a prefix from an email address. */
export function memberCodePrefix(name: string | null | undefined): string {
  const value = name?.trim() || "";
  if (!value || value.includes("@") || /^(?:pet parent|customer|unknown|guru|user|member)$/i.test(value)) return "PAW";
  const first = value.split(/\s+/)[0];
  return first.normalize("NFKD").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 7) || "PAW";
}

export function shortMemberCode(name: string | null | undefined, suffix: number): string {
  if (!Number.isInteger(suffix) || suffix < 0 || suffix > 9999) throw new Error("Invalid referral suffix");
  return memberCodePrefix(name) + "-" + String(suffix).padStart(4, "0");
}
