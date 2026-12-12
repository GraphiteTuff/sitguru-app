/** Eight characters exactly, including the hyphen. Never use an email address. */
export function memberCodePrefix(name: string | null | undefined): string {
  const value = name?.trim() || "";
  if (!value || value.includes("@") || /^(?:pet parent|customer|unknown|guru|user|member)$/i.test(value)) return "PAW";
  return value.split(/\s+/)[0].normalize("NFKD").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 4) || "PAW";
}
export function shortMemberCode(name: string | null | undefined, suffix: number): string {
  const prefix = memberCodePrefix(name);
  const width = 7 - prefix.length;
  if (!Number.isSafeInteger(suffix) || suffix < 0) throw new Error("Invalid referral suffix");
  return prefix + "-" + String(suffix % (10 ** width)).padStart(width, "0");
}
/** Stable client candidate; the stored/validated code is authoritative. */
export function memberCodeCandidate(name: string | null | undefined, id: string): string {
  let hash = 2166136261;
  for (const c of id) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return shortMemberCode(name, hash >>> 0);
}
