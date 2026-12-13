import { supabaseAdmin } from "@/lib/supabase/admin";

/** Reuse only an open, direct, two-person conversation containing this exact pair.
 * Never match group, care, event or department conversations by display name.
 */
export async function findInstantDirectThread(actorId: string, recipientId: string): Promise<string | null> {
  if (!actorId || !recipientId || actorId === recipientId) return null;
  const { data: memberships, error } = await supabaseAdmin
    .from("conversation_participants").select("conversation_id").eq("user_id", recipientId);
  if (error) throw new Error("Unable to check existing conversations.");
  const ids = [...new Set((memberships || []).map(row => String(row.conversation_id)))].filter(Boolean);
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);
    const [threads, members] = await Promise.all([
      supabaseAdmin.from("conversations").select("id,last_message_at,updated_at").in("id", batch).eq("topic", "direct_message").eq("status", "open").is("booking_id", null).is("community_event_id", null),
      supabaseAdmin.from("conversation_participants").select("conversation_id,user_id").in("conversation_id", batch),
    ]);
    if (threads.error || members.error) throw new Error("Unable to check existing conversations.");
    const byThread = new Map<string, Set<string>>();
    for (const member of members.data || []) {
      const id = String(member.conversation_id);
      const people = byThread.get(id) || new Set<string>();
      people.add(String(member.user_id));
      byThread.set(id, people);
    }
    const match = (threads.data || []).filter(thread => {
      const people = byThread.get(String(thread.id));
      return people?.size === 2 && people.has(actorId) && people.has(recipientId);
    }).sort((a,b) => Date.parse(b.last_message_at || b.updated_at || "") - Date.parse(a.last_message_at || a.updated_at || ""))[0];
    if (match) return String(match.id);
  }
  return null;
}
