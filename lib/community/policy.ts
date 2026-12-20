export type Staff = "manager" | "intern" | "supervisor";
export function approvalFor(role: Staff, count: number, promo: boolean) {
  if (count < 1 || count > 100 || (role === "intern" && promo))
    throw Error("Invalid audience");
  if (role === "supervisor") return null;
  if (promo) return "supervisor";
  return role === "intern" && count > 1 ? "manager" : null;
}
export function mayReview(role: Staff, level: string) {
  return role === "supervisor" || (role === "manager" && level === "manager");
}
export function eligible(
  row: {
    phone: string | null;
    agent: string | null;
    service: boolean;
    promotions: boolean;
  },
  role: Staff,
  actor: string,
  promo: boolean,
) {
  return Boolean(
    row.phone &&
    (role !== "intern" || (row.agent === actor && !promo)) &&
    (promo ? row.promotions : row.service),
  );
}
export function compose(author: string, member: string, message: string) {
  const name = (s: string) =>
    s
      .trim()
      .split(/\s/)[0]
      .replace(/[^\p{L}'-]/gu, "")
      .slice(0, 30);
  return (
    "SitGuru • " +
    (name(author) || "Team") +
    "\n" +
    message.trim().replaceAll("{first}", () => name(member) || "there") +
    "\nReply STOP to opt out or HELP for help."
  );
}
export function command(body: string, optOutType?: string) {
  const key = (optOutType || body).trim().toUpperCase();
  if (
    [
      "STOP",
      "STOPALL",
      "UNSUBSCRIBE",
      "CANCEL",
      "END",
      "QUIT",
      "REVOKE",
      "OPTOUT",
      "OPT OUT",
    ].includes(key)
  )
    return "STOP";
  if (["START", "UNSTOP", "YES"].includes(key)) return "START";
  if (["HELP", "INFO"].includes(key)) return "HELP";
  return "MESSAGE";
}
