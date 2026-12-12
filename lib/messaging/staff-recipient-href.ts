import "server-only";
import type { User } from "@supabase/supabase-js";
import { resolveAdminIdentityForUser, type AdminIdentity } from "@/lib/admin/access";
import { canReadAdminMessages } from "@/lib/admin/messaging-access";
import { canUseGrowthPortal } from "@/lib/admin/growth/access";
import { findInternByAccount } from "@/lib/internship/queries";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Route a team-conversation notification to the recipient's own workspace,
 * never based on the sender's requested audience or the recipient's URL input. */
export async function staffInboxPathForUser(user: User, identity?: AdminIdentity | null) {
  const admin = identity === undefined ? await resolveAdminIdentityForUser(user) : identity;
  if (admin?.isSuperUser && canReadAdminMessages(admin)) return "/admin/messages";
  if (canUseGrowthPortal(admin)) return "/manager/messages";
  if (canReadAdminMessages(admin)) return "/admin/messages";
  const intern = await findInternByAccount({ userId: user.id, email: user.email });
  return intern && (!intern.userId || intern.userId === user.id) ? "/intern/messages" : null;
}

export function messengerThreadHref(conversationId: string, inbox?: string | null) {
  const id = encodeURIComponent(conversationId);
  if (inbox === "/admin/messages" || inbox === "/manager/messages" || inbox === "/intern/messages") return `${inbox}?c=${id}`;
  return `/messages/${id}`;
}

export async function staffMessageRecipientHref(userId: string, conversationId: string) {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error || !data.user) return messengerThreadHref(conversationId);
  return messengerThreadHref(conversationId, await staffInboxPathForUser(data.user));
}
