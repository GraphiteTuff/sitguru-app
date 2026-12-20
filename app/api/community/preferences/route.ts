import { db, denied, member, requireOk, session } from "@/lib/community/server";
async function preferences(req: Request) {
  try {
    const user = await session(req);
    let row = await member(user.id);
    if (req.method === "POST") {
      const input = await req.json();
      requireOk(
        row?.phone &&
          !row.blocked &&
          typeof input.service === "boolean" &&
          typeof input.promotions === "boolean" &&
          input.last4 === row.phone.slice(-4),
      );
      const { error } = await db.rpc("community_sms_choice", {
        uid: user.id,
        number_e164: row.phone,
        service_ok: input.service,
        promo_ok: input.promotions,
        origin_key: "settings-v1",
      });
      if (error) throw error;
      row = await member(user.id);
    }
    return Response.json(
      {
        last4: row?.phone?.slice(-4),
        blocked: row?.blocked,
        service: !!row?.service,
        promotions: !!row?.promotions,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return denied();
  }
}
export { preferences as GET, preferences as POST };
