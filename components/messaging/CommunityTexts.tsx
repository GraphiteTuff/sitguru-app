"use client";
import { useRef, useState } from "react";
import { mayReview, type Staff } from "@/lib/community/policy";
type Person = {
  id: string;
  name: string;
  groups: string[];
  agent: string | null;
  service: boolean;
  promotions: boolean;
};
type Entry = {
  id: string;
  member: string;
  body: string;
  author: string;
  state: string;
  created: string;
  due: string;
  approval: string;
  cost?: number;
  currency?: string;
  promo: boolean;
};
type Desk = {
  role: Staff;
  people: Person[];
  agents: string[];
  history: Entry[];
  live: boolean;
  promo: boolean;
};
const field =
  "min-w-0 w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-950";
const button =
  "rounded-xl bg-teal-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const templates = [
  "Hi {first}! How can we help with your account today?",
  "Hi {first}! We’re following up on your booking. Is there anything you need?",
  "Hi {first}! Did the steps we sent resolve your support request?",
];
export default function CommunityTexts() {
  const dialog = useRef<HTMLDialogElement>(null),
    batch = useRef("");
  const [desk, set] = useState<Desk>(),
    [busy, lock] = useState(false),
    [notice, note] = useState(""),
    [selected, pick] = useState<string[]>([]),
    [body, write] = useState(""),
    [due, schedule] = useState(""),
    [promo, marketing] = useState(false),
    [group, filter] = useState("All"),
    [query, search] = useState("");
  const intern = desk?.role === "intern";
  const people = desk?.people || [];
  const shown = people.filter(
    (p) =>
      (group === "All" || p.groups.includes(group)) &&
      p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const allowed = (p: Person) => (promo ? p.promotions : p.service);
  const current =
    selected.length === 1
      ? people.find((p) => p.id === selected[0])
      : undefined;
  const log = (desk?.history || []).filter(
    (e) => !selected.length || selected.includes(e.member),
  );
  const endpoint = "/api/community/desk";
  async function sync(input?: Record<string, unknown>) {
    lock(true);
    note("");
    try {
      if (input) {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!r.ok) throw Error();
        note((await r.json()).message);
        if (input.action === "send") {
          write("");
          schedule("");
          batch.current = "";
        }
      }
      const r = await fetch(endpoint, { cache: "no-store" });
      if (!r.ok) throw Error();
      set(await r.json());
    } catch {
      note(
        "Unable to complete this request. Refresh and check history before trying again.",
      );
    } finally {
      lock(false);
    }
  }
  function send() {
    if (
      !confirm(
        "Submit " +
          selected.length +
          " individual " +
          (promo ? "promotional" : "service") +
          " text(s)" +
          (due ? " for " + new Date(due).toLocaleString() : "") +
          "?",
      )
    )
      return;
    batch.current ||= crypto.randomUUID();
    void sync({
      action: "send",
      members: selected,
      body,
      due: due ? new Date(due).toISOString() : null,
      promo,
      batch: batch.current,
    });
  }
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-2 text-slate-950">
      <span className="pl-2 text-sm font-bold">Messenger</span>
      <button
        type="button"
        className={button}
        onClick={() => {
          dialog.current?.showModal();
          void sync();
        }}
      >
        Community texts
      </button>
      <dialog
        ref={dialog}
        aria-label="Community texts"
        className="m-auto max-h-[92dvh] w-[96vw] max-w-5xl overflow-y-auto rounded-3xl bg-slate-50 text-left text-slate-950 shadow-2xl backdrop:bg-slate-950/50"
      >
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-white p-4">
          <h2 className="mr-auto text-lg font-bold">Community texts</h2>
          <button type="button" disabled={busy} onClick={() => void sync()}>
            Refresh
          </button>
          <button
            type="button"
            className={button}
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
        </header>
        <p role="status" className="px-4 pt-2 text-sm font-bold">
          {busy ? "Working…" : notice}
        </p>
        {desk && (
          <fieldset disabled={busy} className="min-w-0 space-y-3 p-4">
            {!(promo ? desk.promo : desk.live) && (
              <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
                Sending is paused. You can review contacts and history.
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <section className="min-w-0 space-y-2">
                <h3 className="font-bold">
                  {intern ? "My assignments" : "Community"} ·{" "}
                  {shown.filter(allowed).length} opted in
                </h3>
                {!intern && (
                  <select
                    aria-label="Purpose"
                    className={field}
                    value={promo ? "promo" : "service"}
                    onChange={(e) => {
                      marketing(e.target.value === "promo");
                      pick([]);
                      write("");
                    }}
                  >
                    <option value="service">Service & support</option>
                    <option value="promo">Marketing & events</option>
                  </select>
                )}
                <select
                  className={field}
                  aria-label="Audience"
                  value={group}
                  onChange={(e) => {
                    filter(e.target.value);
                    pick([]);
                  }}
                >
                  {[
                    "All",
                    "Pet Parents",
                    "Gurus",
                    "Ambassadors",
                    "Partners",
                    "Creators",
                    "Staff",
                  ].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
                <input
                  className={field}
                  aria-label="Search names"
                  placeholder="Search names"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value);
                    pick([]);
                  }}
                />
                <div className="flex flex-wrap justify-between gap-2 text-sm font-bold text-teal-900">
                  <button
                    type="button"
                    onClick={() =>
                      pick(
                        shown
                          .filter(allowed)
                          .slice(0, 100)
                          .map((p) => p.id),
                      )
                    }
                  >
                    Select eligible (up to 100)
                  </button>
                  <button type="button" onClick={() => pick([])}>
                    Clear
                  </button>
                </div>
                <div className="max-h-60 overflow-auto rounded-xl border bg-white md:max-h-96">
                  {!shown.length && <p className="p-3">No matching members.</p>}
                  {shown.map((p) => (
                    <label
                      className="flex items-center gap-3 border-b p-3"
                      key={p.id}
                    >
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-teal-800"
                        checked={selected.includes(p.id)}
                        onChange={(e) =>
                          pick(
                            e.target.checked
                              ? [...selected, p.id]
                              : selected.filter((id) => id !== p.id),
                          )
                        }
                      />
                      <span className="min-w-0 break-words text-sm font-bold">
                        {p.name}
                        <small className="block font-normal text-slate-700">
                          {p.groups.join(" · ")} ·{" "}
                          {allowed(p) ? "Opted in" : "Sending unavailable"}
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
                {!intern && current && (
                  <label className="block text-sm">
                    Assigned intern
                    <select
                      className={field}
                      value={current.agent || ""}
                      onChange={(e) =>
                        void sync({
                          action: "assign",
                          member: current.id,
                          agent: e.target.value,
                        })
                      }
                    >
                      <option value="">Unassigned</option>
                      {people
                        .filter((p) => desk.agents.includes(p.id))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
              </section>
              <section className="min-w-0 space-y-3">
                <h3 className="font-bold">
                  {current?.name || selected.length + " selected"} ·{" "}
                  {promo ? "Promotional" : "Service"} SMS
                </h3>
                {!promo && (
                  <select
                    className={field}
                    aria-label="Insert template"
                    value=""
                    onChange={(e) => write(e.target.value)}
                  >
                    <option value="">Insert a template</option>
                    {templates.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                )}
                <textarea
                  className={field}
                  rows={4}
                  maxLength={480}
                  placeholder="Write a message. Use {first} for their name."
                  aria-label="Message"
                  value={body}
                  onChange={(e) => write(e.target.value)}
                />
                <p className="text-sm text-slate-700">
                  {body.length}/480 · SitGuru adds your first name and STOP
                  instructions.{" "}
                  {promo
                    ? "Manager campaigns require admin approval."
                    : "No promotions. Intern groups require approval."}
                </p>
                <label className="block text-sm">
                  Schedule in your local time, or leave blank for the next
                  dispatch
                  <input
                    type="datetime-local"
                    className={field}
                    value={due}
                    onChange={(e) => schedule(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className={button}
                  disabled={
                    !(promo ? desk.promo : desk.live) ||
                    !body.trim() ||
                    !selected.length ||
                    selected.length > 100 ||
                    selected.some(
                      (id) => !people.some((p) => p.id === id && allowed(p)),
                    )
                  }
                  onClick={send}
                >
                  {(intern && selected.length > 1) ||
                  (promo && desk.role === "manager")
                    ? "Request approval"
                    : due
                      ? "Schedule texts"
                      : "Queue texts"}
                </button>
                <h3 className="border-t pt-3 font-bold">Recent activity</h3>
                {!intern && (
                  <p className="text-sm">
                    Reported USD cost for visible messages · $
                    {log
                      .filter((e) => e.currency === "USD")
                      .reduce((sum, e) => sum + Number(e.cost || 0), 0)
                      .toFixed(4)}{" "}
                    · {log.filter((e) => e.state === "delivered").length}{" "}
                    delivered
                  </p>
                )}
                <div className="max-h-80 space-y-2 overflow-auto">
                  {!log.length && <p>No recent texts.</p>}
                  {log.map((e) => (
                    <article
                      key={e.id}
                      className={
                        "rounded-2xl p-3 text-sm " +
                        (e.state === "received" ? "bg-sky-100" : "bg-white")
                      }
                    >
                      <strong>
                        {people.find((p) => p.id === e.member)?.name ||
                          "Member"}{" "}
                        · {e.author} · {e.state}
                      </strong>
                      <p>
                        {new Date(e.due).toLocaleString()}{" "}
                        {e.promo ? "· Promotional" : ""}
                      </p>
                      <p className="my-2 whitespace-pre-wrap break-words">
                        {e.body}
                      </p>
                      {e.state === "review" &&
                        mayReview(desk.role, e.approval) && (
                          <button
                            type="button"
                            className={button}
                            onClick={() =>
                              void sync({ action: "approve", id: e.id })
                            }
                          >
                            Approve
                          </button>
                        )}
                      {["review", "queued"].includes(e.state) && (
                        <button
                          type="button"
                          className="ml-2 text-rose-800"
                          onClick={() =>
                            void sync({ action: "cancel", id: e.id })
                          }
                        >
                          Cancel
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </fieldset>
        )}
      </dialog>
    </div>
  );
}
