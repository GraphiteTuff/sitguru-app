"use client";

import InternAutosaveForm from "@/components/internship/InternAutosaveForm";

export default function InternAutosaveVerification() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-black text-slate-950">Intern autosave check</h1>
      <p className="text-sm font-semibold text-slate-600">
        Type in the assignment notes, wait for autosave, then reload. The notes should come back.
      </p>
      <InternAutosaveForm
        storageKey="sitguru-intern-draft:verification:assignment"
        className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4"
        saveLabel="Save"
      >
        <label className="block text-sm font-black text-slate-800">
          Assignment notes
          <textarea
            name="notes"
            rows={4}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            placeholder="Campus story draft"
          />
        </label>
        <label className="block text-sm font-black text-slate-800">
          Work link
          <input
            name="workUrl"
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            placeholder="https://"
          />
        </label>
      </InternAutosaveForm>
    </main>
  );
}
