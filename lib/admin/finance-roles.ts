export const FINANCE_ROLES = [
  "owner",
  "super_admin",
  "admin",
  "finance_admin",
  "finance",
  "accounting",
  "bookkeeper",
] as const;

export function isFinanceRole(role: string | null | undefined) {
  return FINANCE_ROLES.includes(
    String(role ?? "").trim().toLowerCase() as (typeof FINANCE_ROLES)[number],
  );
}
