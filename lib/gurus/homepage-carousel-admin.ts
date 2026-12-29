import type { AdminIdentity } from "../admin/identity";

/** Read-only portal viewers and unrelated administrative desks cannot curate the homepage. */
export function canManageHomepageCarousel(identity: Pick<AdminIdentity, "canAccessAdmin" | "isSuperUser" | "role" | "modules"> | null): boolean {
  if (!identity?.canAccessAdmin) return false;
  if (identity.isSuperUser) return true;
  return identity.modules.operations &&
    ["admin", "operations", "operations_admin", "guru_approvals_admin"].includes(identity.role);
}

export type HomepageCarouselAdminRow = {
  id: string;
  name: string;
  location: string;
  photo: string;
  included: boolean;
  joined: string | null;
  href: string;
};
