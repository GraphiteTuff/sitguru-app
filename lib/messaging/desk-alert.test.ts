import { test } from "node:test";
import assert from "node:assert/strict";
import { selectDeskMessageAlert } from "./desk-alert";
import { isUnreadIncomingForRecipient } from "./incoming-unread";

test("desk badge opens newest unread thread and uses the inbox total", () => {
  assert.deepEqual(selectDeskMessageAlert("/manager/messages", [
    { id: "read", unreadCount: 0, updatedAt: "2026-12-12" },
    { id: "old", unreadCount: 1, updatedAt: "2026-12-10" },
    { id: "new", unreadCount: 2, updatedAt: "2026-12-11" },
  ]), { count: 3, href: "/manager/messages?c=new" });
});
test("other workspace unread opens the server-provided conversation", () => {
  assert.deepEqual(selectDeskMessageAlert("/manager/messages", [], [
    { conversationId: "market", href: "/messages/market" },
  ], 1), { count: 1, href: "/messages/market" });
});
test("read local or invalid alerts do not leave an unopenable badge", () => {
  assert.deepEqual(selectDeskMessageAlert("/intern/messages", [{ id: "read", unreadCount: 0 }], [
    { conversationId: "read", href: "/intern/messages?c=read" },
    { conversationId: "bad", href: "//external.example" },
  ], 2), { count: 0, href: "/intern/messages" });
});
test("recipient, read flags, and membership timestamp govern unread state", () => {
  const message = { id: "m", sender_id: "sender", recipient_id: "reader", created_at: "2026-12-12T12:00:00Z", is_read: false };
  assert.equal(isUnreadIncomingForRecipient(message, "reader"), true);
  assert.equal(isUnreadIncomingForRecipient(message, "other"), false);
  assert.equal(isUnreadIncomingForRecipient(message, "sender"), false);
  assert.equal(isUnreadIncomingForRecipient({ ...message, read_at: "2026-12-12T12:01:00Z" }, "reader"), false);
  assert.equal(isUnreadIncomingForRecipient(message, "reader", "2026-12-12T12:01:00Z"), false);
  assert.equal(isUnreadIncomingForRecipient({ ...message, is_deleted: true }, "reader"), false);
});
