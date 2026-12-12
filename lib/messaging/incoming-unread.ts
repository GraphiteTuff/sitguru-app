/** A message is unread only for its intended reader, never its sender. */
export type IncomingMessageReadState = {
  id?: string | null;
  sender_id?: string | null;
  recipient_id?: string | null;
  is_read?: boolean | null;
  read_at?: string | null;
  status?: string | null;
  is_deleted?: boolean | null;
  created_at?: string | null;
};

export function isUnreadIncomingForRecipient(
  message: IncomingMessageReadState,
  readerId: string,
  lastReadAt?: string | null,
) {
  const status = (message.status || "").trim().toLowerCase();
  if (!message.id || message.is_deleted || message.sender_id === readerId) return false;
  if (message.recipient_id && message.recipient_id !== readerId) return false;
  if (message.is_read === true || status === "read" || status === "archived" || message.read_at) return false;
  if (lastReadAt && message.created_at) {
    const created = Date.parse(message.created_at);
    const read = Date.parse(lastReadAt);
    if (Number.isFinite(created) && Number.isFinite(read) && created <= read) return false;
  }
  return true;
}
