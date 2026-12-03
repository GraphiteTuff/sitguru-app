import { supabaseAdmin } from "@/lib/supabase/admin";

type ProfilePhoto = {
  id: string;
  user_id?: string | null;
  avatar_url?: string | null;
  profile_photo_url?: string | null;
  photo_url?: string | null;
  image_url?: string | null;
};

function safePhoto(value: unknown): string {
  const photo = typeof value === "string" ? value.trim() : "";
  if (!photo) return "";
  if (photo.startsWith("/") && !photo.startsWith("//") && !photo.includes("\\")) return photo;
  try {
    const url = new URL(photo);
    if (url.protocol === "https:" && !url.username && !url.password) return photo;
  } catch {
    // Ignore unavailable or malformed image paths.
  }
  return "";
}

function profilePhoto(row: ProfilePhoto) {
  return [row.avatar_url,row.profile_photo_url,row.photo_url,row.image_url].map(safePhoto).find(Boolean) || "";
}

/** Call only after the Admin payment-center authorization check.
 * Resolve exact account IDs, never names or emails; return image URLs only.
 * A missing photo must not prevent reviewing or approving payment periods.
 */
export async function loadTeamPaymentAvatars(userIds: string[]): Promise<Record<string,string>> {
  const ids = [...new Set(userIds.filter(id => /^[0-9a-f-]{36}$/i.test(id)))];
  const avatars: Record<string,string> = {};
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset,offset+100);
    const fields = "id,user_id,avatar_url,profile_photo_url,photo_url,image_url";
    const [primary,legacy,interns] = await Promise.all([
      supabaseAdmin.from("profiles").select(fields).in("id",batch),
      supabaseAdmin.from("profiles").select(fields).in("user_id",batch),
      supabaseAdmin.from("internship_interns").select("user_id,avatar_url").in("user_id",batch),
    ]);
    if (primary.error || legacy.error || interns.error) console.warn("[team-payments] One or more avatar lookups unavailable");
    for (const row of primary.data || []) {
      const photo = profilePhoto(row);
      if (batch.includes(row.id) && photo) avatars[row.id] = photo;
    }
    for (const row of legacy.data || []) {
      const photo = profilePhoto(row);
      if (row.user_id && batch.includes(row.user_id) && !avatars[row.user_id] && photo) avatars[row.user_id] = photo;
    }
    for (const row of interns.data || []) {
      const photo = safePhoto(row.avatar_url);
      if (row.user_id && batch.includes(row.user_id) && !avatars[row.user_id] && photo) avatars[row.user_id] = photo;
    }
  }
  return avatars;
}
