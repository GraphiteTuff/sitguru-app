import twilio from "twilio";
import { db } from "@/lib/community/server";
import { command } from "@/lib/community/policy";
export async function POST(req: Request) {
  const token = process.env.TWILIO_AUTH_TOKEN,
    origin = process.env.COMMUNITY_SMS_ORIGIN;
  const url = new URL(req.url);
  const params = Object.fromEntries(new URLSearchParams(await req.text()));
  const signature = req.headers.get("x-twilio-signature");
  if (
    !token ||
    !origin ||
    !signature ||
    !twilio.validateRequest(
      token,
      signature,
      origin + url.pathname + url.search,
      params,
    ) ||
    params.AccountSid !== process.env.TWILIO_ACCOUNT_SID ||
    !params.MessageSid
  )
    return new Response(null, { status: 403 });
  const sid = params.MessageSid,
    id = url.searchParams.get("id");
  if (id) {
    const state = params.MessageStatus;
    const prior = [
      "sending",
      "unknown",
      "submitted",
      "accepted",
      "scheduled",
      "provider_queue",
      "sent",
    ];
    if (
      [
        "delivered",
        "undelivered",
        "failed",
        "sent",
        "queued",
        "canceled",
      ].includes(state)
    ) {
      await db
        .from("community_sms")
        .update({ state: state === "queued" ? "provider_queue" : state, sid })
        .eq("id", id)
        .eq("phone", params.To)
        .in("state", state === "queued" ? prior.slice(0, -1) : prior)
        .throwOnError();
    }
    return new Response(null, { status: 204 });
  }
  if (
    !process.env.TWILIO_MESSAGING_SERVICE_SID ||
    params.MessagingServiceSid !== process.env.TWILIO_MESSAGING_SERVICE_SID ||
    !params.From
  )
    return new Response(null, { status: 403 });
  const phone = params.From;
  const { data: person } = await db
    .from("community_sms_directory")
    .select("id,blocked")
    .eq("phone", phone)
    .maybeSingle()
    .throwOnError();
  const action = command(params.Body || "", params.OptOutType);
  let reply = "";
  if (action === "STOP" || action === "START") {
    await db
      .rpc("community_sms_choice", {
        uid: person?.id ?? null,
        number_e164: phone,
        service_ok: false,
        promo_ok: false,
        origin_key: action,
      })
      .throwOnError();
  } else if (action === "HELP" && !params.OptOutType) {
    reply =
      "<Message>SitGuru support@sitguru.com. Reply STOP to opt out.</Message>";
  } else if (action === "MESSAGE" && person && !person.blocked && params.Body) {
    await db
      .from("community_sms")
      .upsert(
        {
          sid,
          phone,
          member: person.id,
          author: "Member",
          state: "received",
          body: params.Body.slice(0, 1600),
        },
        { onConflict: "sid", ignoreDuplicates: true },
      )
      .throwOnError();
  }
  return new Response("<Response>" + reply + "</Response>", {
    headers: { "Content-Type": "text/xml" },
  });
}
