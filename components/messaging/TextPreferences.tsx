"use client";
import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { SMS_TRANSACTIONAL_OPT_IN_LABEL } from "@/lib/sms/disclosures";
type Choice = {
  last4?: string;
  blocked: boolean;
  service: boolean;
  promotions: boolean;
};
export default function TextPreferences() {
  const [choice, set] = useState<Choice>(),
    [status, note] = useState("Loading text preferences…"),
    [busy, lock] = useState(false);
  async function sync(value: Choice) {
    lock(true);
    try {
      const r = await fetch("/api/community/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      if (!r.ok) throw Error();
      set(await r.json());
      note("Text preferences saved.");
    } catch {
      note("Could not save preferences. Please refresh.");
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetch("/api/community/preferences", { cache: "no-store", signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (!signal.aborted) {
          set(data);
          note("");
        }
      })
      .catch(() => {
        if (!signal.aborted)
          note("Could not load preferences. Please refresh.");
      });
    return () => controller.abort();
  }, []);
  return (
    <section
      id="texts"
      className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 !text-slate-900 shadow-sm sm:p-7"
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-teal-50 text-teal-800"><Smartphone size={24}/></span>
        <div><h2 className="text-xl font-black !text-slate-950">Text messages</h2><p className="text-sm !text-slate-600">Choose whether SitGuru can contact your verified mobile number.</p></div>
      </div>
      {choice &&
        (!choice.last4 ? (
          <p>Verify a US mobile number on your account to enable texts.</p>
        ) : choice.blocked ? (
          <p>
            Texts are stopped. Reply START to the SitGuru number, then return
            here to choose your preferences.
          </p>
        ) : (
          <fieldset disabled={busy} className="space-y-4 text-sm leading-6">
            <legend className="mb-3">Mobile ending in {choice.last4}</legend>
            {(["service", "promotions"] as const).map((key) => (
              <label key={key} className="flex items-start gap-3">
                <input
                  className="mt-1 size-5 shrink-0 accent-teal-700"
                  type="checkbox"
                  checked={choice[key]}
                  onChange={(e) => {
                    set({ ...choice, [key]: e.target.checked });
                    note("");
                  }}
                />
                <span>
                  {key === "service"
                    ? SMS_TRANSACTIONAL_OPT_IN_LABEL
                    : "I agree to receive recurring automated marketing texts from SitGuru about offers, events and community news at this number. Consent is optional and is not required to purchase. Frequency varies. Message and data rates may apply. Reply STOP to cancel or HELP for help."}
                </span>
              </label>
            ))}
            <p>
              <a className="underline" href="/privacy">
                Privacy Policy
              </a>{" "}
              ·{" "}
              <a className="underline" href="/terms">
                Terms
              </a>{" "}
              · support@sitguru.com
            </p>
            <button
              type="button"
              className="min-h-11 rounded-xl bg-teal-800 px-4 py-3 text-sm font-bold !text-white"
              onClick={() => {
                void sync(choice);
              }}
            >
              {busy ? "Saving…" : "Save text preferences"}
            </button>
          </fieldset>
        ))}
      {status && <p role="status" className="mt-3 text-sm !text-slate-700">{status}</p>}
    </section>
  );
}
