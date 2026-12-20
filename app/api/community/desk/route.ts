import {
  db,
  denied,
  live,
  requireOk,
  session,
  staff,
} from "@/lib/community/server";
import {
  approvalFor,
  compose,
  eligible,
  mayReview,
} from "@/lib/community/policy";

export async function GET(req: Request) {
  try {
    const user = await session(req);
    const role = await staff(user);
    const intern = role === "intern";
    let query = db
      .from("community_sms_directory")
      .select("id,name,groups,agent,service,promotions")
      .order("name");
    if (intern) query = query.eq("agent", user.id);
    const { data: people, error } = await query;
    requireOk(people && !error);
    const member = new URL(req.url).searchParams.get("member");
    if (member) requireOk(people.some((p) => p.id === member));
    let log = db
      .from("community_sms")
      .select(
        "id,member,author,body,state,approval,due,created,promo" +
          (intern ? "" : ",cost,currency"),
      )
      .order("created", { ascending: false });
    if (member) log = log.eq("member", member);
    else if (intern)
      log = log.in(
        "member",
        people.map((p) => p.id),
      );
    const history =
      intern && !people.length
        ? []
        : (await log.limit(200).throwOnError()).data;
    const agents = intern
      ? []
      : (
          await db
            .from("internship_interns")
            .select("user_id")
            .eq("portal_enabled", true)
            .eq("status", "active")
            .throwOnError()
        ).data;
    return Response.json(
      {
        role,
        people,
        agents: agents.map((a) => a.user_id),
        history,
        live: live(),
        promo: live(true),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return denied();
  }
}

export async function POST(req: Request) {
  try {
    const user = await session(req);
    const role = await staff(user);
    const input = await req.json();
    if (input.action === "assign") {
      requireOk(role !== "intern");
      if (input.agent) {
        const { data } = await db
          .from("internship_interns")
          .select("id")
          .eq("portal_enabled", true)
          .eq("status", "active")
          .eq("user_id", input.agent)
          .limit(1);
        requireOk(data?.length);
        await db
          .from("community_sms_assignments")
          .upsert({
            member: input.member,
            agent: input.agent,
            assigned_by: user.id,
            assigned_at: new Date().toISOString(),
          })
          .throwOnError();
      } else
        await db
          .from("community_sms_assignments")
          .delete()
          .eq("member", input.member)
          .throwOnError();
    } else if (["approve", "cancel"].includes(input.action)) {
      const { data: r } = await db
        .from("community_sms")
        .select("*")
        .eq("id", input.id)
        .single();
      requireOk(r && (r.state === "review" || r.state === "queued"));
      const approve = input.action === "approve";
      if (approve)
        requireOk(
          r.state === "review" &&
            mayReview(role, r.approval) &&
            r.actor !== user.id &&
            live(r.promo),
        );
      else
        requireOk(
          role === "supervisor" ||
            r.actor === user.id ||
            (role === "manager" && !r.promo),
        );
      await db
        .from("community_sms")
        .update({ state: approve ? "queued" : "cancelled", reviewer: user.id })
        .eq("id", r.id)
        .eq("state", r.state)
        .select("id")
        .single()
        .throwOnError();
    } else {
      requireOk(
        input.action === "send" &&
          typeof input.body === "string" &&
          input.body.trim() &&
          input.body.length <= 480 &&
          Array.isArray(input.members),
      );
      const promo = input.promo === true;
      const approval = approvalFor(role, input.members.length, promo);
      requireOk(live(promo));
      const due = input.due ? new Date(input.due) : new Date();
      requireOk(
        due.getTime() >= Date.now() - 60000 &&
          due.getTime() < Date.now() + 30 * 86400000,
      );
      const { data: people } = await db
        .from("community_sms_directory")
        .select("*")
        .in("id", input.members)
        .throwOnError();
      requireOk(
        people.length === input.members.length &&
          people.every((p) => eligible(p, role, user.id, promo)),
      );
      const { data: profile } = await db
        .from("profiles")
        .select("first_name")
        .eq("id", user.id)
        .maybeSingle();
      const author = profile?.first_name || "Team";
      requireOk(typeof input.batch === "string");
      await db
        .from("community_sms")
        .insert(
          people.map((p) => ({
            batch: input.batch,
            actor: user.id,
            sender_role: role,
            author,
            member: p.id,
            phone: p.phone,
            promo,
            approval,
            body: compose(author, p.name, input.body),
            due: due.toISOString(),
            state: approval ? "review" : "queued",
          })),
        )
        .throwOnError();
      return Response.json({
        message: approval ? "Submitted for approval" : "Queued for delivery",
      });
    }
    return Response.json({ message: "Updated" });
  } catch {
    return denied();
  }
}
