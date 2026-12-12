type DeskThread = { id: string; unreadCount?: number; updatedAt?: string };
type OtherAlert = { conversationId?: string; href?: string };
export type DeskMessageAlert = { count: number; href: string };

/** Prefer the actual desk inbox. Other unread messages retain their authorized
 * Messenger destination, rather than sending the user to an empty desk inbox. */
export function selectDeskMessageAlert(
  inboxPath: string,
  conversations: DeskThread[],
  otherAlerts: OtherAlert[] = [],
  otherUnreadCount = 0,
): DeskMessageAlert {
  const unread = conversations.filter(thread => thread.id && (thread.unreadCount || 0) > 0);
  const first = [...unread].sort((a, b) => (Date.parse(b.updatedAt || "") || 0) - (Date.parse(a.updatedAt || "") || 0))[0];
  if (first) return {
    count: unread.reduce((sum, thread) => sum + (thread.unreadCount || 0), 0),
    href: inboxPath + "?c=" + encodeURIComponent(first.id),
  };
  // Do not surface a stale alert for an already-read local thread.
  const known = new Set(conversations.map(thread => thread.id));
  const other = otherAlerts.find(alert => alert.conversationId && !known.has(alert.conversationId) &&
    typeof alert.href === "string" && /^\/(?:admin\/messages|manager\/messages|intern\/messages|messages\/)[^\\]*$/.test(alert.href));
  if (other?.href && otherUnreadCount > 0) return { count: otherUnreadCount, href: other.href };
  return { count: 0, href: inboxPath };
}
