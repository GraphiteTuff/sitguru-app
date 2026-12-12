import type { AdminIdentity } from "./identity";

/** HQ messaging is an Operations capability, not a marketplace profile role. */
export function canReadAdminMessages(identity: AdminIdentity | null): boolean {
  return Boolean(identity?.canAccessAdmin && (identity.isSuperUser || identity.modules.operations));
}

export function canWriteAdminMessages(identity: AdminIdentity | null): boolean {
  return Boolean(identity && canReadAdminMessages(identity) &&
    (identity.isSuperUser || !identity.role.endsWith("_viewer")));
}
