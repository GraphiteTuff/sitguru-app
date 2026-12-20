import twilio from "twilio";
import { db, live, member, staff } from "@/lib/community/server";
import { eligible, mayReview } from "@/lib/community/policy";
export const maxDuration = 60;
async function currentRole(id: string) {
  const {
    data: { user },
  } = await db.auth.admin.getUserById(id);
  if (!user) throw Error("No staff account");
  return staff(user);
}
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 403 });
  if (!live()) return Response.json({ paused: true });
  const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN,
    { timeout: 8000, autoRetry: false },
  );
  const { data } = await db
    .from("community_sms")
    .select("*")
    .eq("state", "queued")
    .lte("due", new Date().toISOString())
    .order("due")
    .limit(10)
    .throwOnError();
  await Promise.all(
    data.map(async (item) => {
      const { data: claim } = await db
        .from("community_sms")
        .update({ state: "sending" })
        .eq("id", item.id)
        .eq("state", "queued")
        .select("id")
        .maybeSingle();
      if (!claim) return;
      async function finish(state: string, sid?: string) {
        await db
          .from("community_sms")
          .update({ state, sid })
          .eq("id", item.id)
          .eq("state", "sending")
          .throwOnError();
      }
      let attempted = false;
      try {
        const role = await currentRole(item.actor);
        if (
          item.approval &&
          (!item.reviewer ||
            !mayReview(await currentRole(item.reviewer), item.approval))
        )
          return finish("cancelled");
        if (role !== item.sender_role) return finish("cancelled");
        if (
          !item.approval &&
          ((item.promo && role !== "supervisor") ||
            (role === "intern" && item.sender_role !== "intern"))
        )
          return finish("cancelled");
        const p = await member(item.member);
        if (
          !live(item.promo) ||
          !p ||
          p.phone !== item.phone ||
          !eligible(p, role, item.actor, item.promo)
        )
          return finish("cancelled");
        attempted = true;
        const sent = await client.messages.create({
          messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID!,
          to: p.phone,
          body: item.body,
          statusCallback:
            process.env.COMMUNITY_SMS_ORIGIN +
            "/api/community/webhook?id=" +
            item.id,
        });
        await finish("submitted", sent.sid);
      } catch {
        // A timeout can mean Twilio accepted the text. Never retry an ambiguous send.
        await finish(attempted ? "unknown" : "cancelled");
      }
    }),
  );
  const { data: prices } = await db
    .from("community_sms")
    .select("id,sid")
    .not("sid", "is", null)
    .is("cost", null)
    .gt("created", new Date(Date.now() - 7 * 86400000).toISOString())
    .order("created", { ascending: false })
    .limit(10);
  await Promise.allSettled(
    (prices || []).map(async (row) => {
      const m = await client.messages(row.sid).fetch();
      if (m.price != null)
        await db
          .from("community_sms")
          .update({ cost: Math.abs(Number(m.price)), currency: m.priceUnit })
          .eq("id", row.id);
    }),
  );
  return Response.json({ processed: data.length });
}
