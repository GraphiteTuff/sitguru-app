import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type FollowUp = {
  member_type: string;
  member_user_id: string | null;
  source_type: string | null;
  source_record_id: string | null;
};

type MemberPhoto = {
  id: string;
  user_id: string | null;
  avatar_url?: string | null;
  profile_photo_url?: string | null;
  photo_url?: string | null;
  image_url?: string | null;
};

function photoUrl(row?: MemberPhoto): string | null {
  if (!row) return null;
  // Only render real hosted images. Don't use nonpublic storage paths or
  // substitute an AI-generated portrait for a real member.
  for (const value of [
    row.profile_photo_url,
    row.avatar_url,
    row.photo_url,
    row.image_url,
  ]) {
    if (!value) continue;
    try {
      const url = new URL(value);
      if (url.protocol === "https:" || url.protocol === "http:") return value;
    } catch {
      // Some older records contain relative/private storage paths.
    }
  }
  return null;
}

/** Resolve existing member photos only after the caller's staff authorization. */
export async function attachFollowUpAvatars<T extends FollowUp>(
  tasks: T[],
): Promise<Array<T & { member_avatar_url: string | null }>> {
  if (!tasks.length) return [];

  const ids = (values: Array<string | null | undefined>) =>
    [...new Set(values.filter((v): v is string => Boolean(v)))];

  const guruIds = ids(
    tasks.filter((t) => t.source_type === "gurus").map((t) => t.source_record_id),
  );
  const profileIds = ids(
    tasks.filter((t) => t.source_type === "profiles").map((t) => t.source_record_id),
  );
  const guruUsers = ids(
    tasks.filter((t) => t.member_type === "guru").map((t) => t.member_user_id),
  );
  const otherUsers = ids(
    tasks.filter((t) => t.member_type !== "guru").map((t) => t.member_user_id),
  );

  const db = createSupabaseAdminClient();
  const guruFields = "id,user_id,avatar_url,profile_photo_url,photo_url,image_url";
  const profileFields = "id,user_id,avatar_url,profile_photo_url,photo_url,image_url";
  const requests = [
    guruIds.length
      ? db.from("gurus").select(guruFields).in("id", guruIds)
      : Promise.resolve({ data: [] as MemberPhoto[], error: null }),
    guruUsers.length
      ? db.from("gurus").select(guruFields).in("user_id", guruUsers)
      : Promise.resolve({ data: [] as MemberPhoto[], error: null }),
    profileIds.length
      ? db.from("profiles").select(profileFields).in("id", profileIds)
      : Promise.resolve({ data: [] as MemberPhoto[], error: null }),
    ids([...guruUsers, ...otherUsers]).length
      ? db.from("profiles").select(profileFields).in("user_id", ids([...guruUsers, ...otherUsers]))
      : Promise.resolve({ data: [] as MemberPhoto[], error: null }),
  ];

  const results = await Promise.all(requests);
  // A missing photo must not prevent the rest of the follow-up list loading.
  if (results.some((r) => r.error)) {
    console.warn("[pack-followups] One or more member photo lookups failed");
  }

  const byGuruId = new Map<string, string>();
  const byGuruUser = new Map<string, string>();
  const byProfileId = new Map<string, string>();
  const byProfileUser = new Map<string, string>();

  function capture(
    rows: MemberPhoto[] | null,
    byId: Map<string, string>,
    byUser: Map<string, string>,
  ) {
    for (const row of rows || []) {
      const photo = photoUrl(row);
      if (!photo) continue;
      if (!byId.has(row.id)) byId.set(row.id, photo);
      if (row.user_id && !byUser.has(row.user_id)) byUser.set(row.user_id, photo);
    }
  }

  capture(results[0].data as MemberPhoto[] | null, byGuruId, byGuruUser);
  capture(results[1].data as MemberPhoto[] | null, byGuruId, byGuruUser);
  capture(results[2].data as MemberPhoto[] | null, byProfileId, byProfileUser);
  capture(results[3].data as MemberPhoto[] | null, byProfileId, byProfileUser);

  return tasks.map((task) => {
    const user = task.member_user_id || "";
    const source = task.source_record_id || "";
    const member_avatar_url =
      task.member_type === "guru"
        ? (task.source_type === "gurus" ? byGuruId.get(source) : null) ||
          byGuruUser.get(user) ||
          byProfileUser.get(user) ||
          null
        : (task.source_type === "profiles" ? byProfileId.get(source) : null) ||
          byProfileUser.get(user) ||
          null;
    return { ...task, member_avatar_url };
  });
}
