"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CircleHelp } from "lucide-react";
import DeskPageHero from "@/components/manager/DeskPageHero";
import {
  saveInternHelpStaffFaq,
  setInternHelpStaffFaqStatus,
} from "@/lib/internship/intern-help-staff-actions";
import { INTERN_HELP_FAQS, internHelpFaqById } from "@/lib/internship/intern-help-faqs";
import {
  INTERN_HELP_FAQ_CATEGORIES,
  internHelpFaqArticleChoices,
  internHelpFaqKeywords,
  validateInternHelpStaffFaq,
  type InternHelpStaffFaqRecord,
} from "@/lib/internship/intern-help-staff";
import {
  readLocalStaffInternHelpFaqRecords,
  writeLocalStaffInternHelpFaqRecords,
} from "@/lib/internship/intern-help-staff-local";
import {
  clearInternDraft,
  internDraftStorageKey,
  readInternDraft,
  writeInternDraft,
} from "@/lib/internship/intern-draft-storage";

const DRAFT_KEY = internDraftStorageKey(["staff-intern-help"]);
const ARTICLES = internHelpFaqArticleChoices();

type EditorDraft = {
  id: string;
  builtinId: string;
  question: string;
  answer: string;
  category: string;
  articleSlug: string;
  keywords: string;
};

const EMPTY_DRAFT: EditorDraft = {
  id: "",
  builtinId: "",
  question: "",
  answer: "",
  category: "Getting started",
  articleSlug: "student-guide",
  keywords: "",
};

function draftFromRecord(record: InternHelpStaffFaqRecord): EditorDraft {
  return {
    id: record.id,
    builtinId: record.builtinId || "",
    question: record.question,
    answer: record.answer,
    category: record.category,
    articleSlug: record.articleSlug,
    keywords: record.keywords.join(", "),
  };
}

function nowIso() {
  return new Date().toISOString();
}

export default function InternSuccessFaqEditor({
  records,
  notice = "",
  error = "",
  preview = false,
}: {
  records: InternHelpStaffFaqRecord[];
  notice?: string;
  error?: string;
  preview?: boolean;
}) {
  const [localRecords, setLocalRecords] = useState(records);
  const [draft, setDraft] = useState<EditorDraft>(EMPTY_DRAFT);
  const [localNotice, setLocalNotice] = useState(notice);
  const [localError, setLocalError] = useState(error);
  const [draftReady, setDraftReady] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const visibleRecords = preview ? localRecords : records;
  const published = visibleRecords.filter((row) => row.status === "published");
  const hidden = visibleRecords.filter((row) => row.status === "archived");
  const overrideByBuiltin = useMemo(() => {
    const map = new Map<string, InternHelpStaffFaqRecord>();
    for (const row of published) {
      if (row.builtinId) map.set(row.builtinId, row);
    }
    return map;
  }, [published]);
  const added = published.filter((row) => !row.builtinId);

  useEffect(() => {
    void Promise.resolve().then(() => {
      if (preview) setLocalRecords(readLocalStaffInternHelpFaqRecords());
      const stored = readInternDraft(DRAFT_KEY);
      if (stored) {
        setDraft({
          id: typeof stored.id === "string" ? stored.id : "",
          builtinId: typeof stored.builtinId === "string" ? stored.builtinId : "",
          question: typeof stored.question === "string" ? stored.question : "",
          answer: typeof stored.answer === "string" ? stored.answer : "",
          category: typeof stored.category === "string" ? stored.category : "Getting started",
          articleSlug: typeof stored.articleSlug === "string" ? stored.articleSlug : "student-guide",
          keywords: typeof stored.keywords === "string" ? stored.keywords : "",
        });
      }
      setDraftReady(true);
    });
  }, [preview]);

  useEffect(() => {
    if (!draftReady) return;
    writeInternDraft(DRAFT_KEY, draft);
  }, [draft, draftReady]);

  function updateDraft(patch: Partial<EditorDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function startNew() {
    setDraft(EMPTY_DRAFT);
    setLocalError("");
    formRef.current?.querySelector<HTMLInputElement>("#staff-faq-question")?.focus();
  }

  function editBuiltin(faqId: string) {
    const builtin = internHelpFaqById(faqId);
    if (!builtin) return;
    const override = overrideByBuiltin.get(faqId);
    setDraft(
      override
        ? draftFromRecord(override)
        : {
            id: "",
            builtinId: builtin.id,
            question: builtin.question,
            answer: builtin.answer,
            category: INTERN_HELP_FAQ_CATEGORIES.includes(
              builtin.category as (typeof INTERN_HELP_FAQ_CATEGORIES)[number],
            )
              ? builtin.category
              : "Getting started",
            articleSlug: builtin.articleSlug,
            keywords: builtin.keywords.join(", "),
          },
    );
    setLocalError("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function persistPreview(next: InternHelpStaffFaqRecord[]) {
    writeLocalStaffInternHelpFaqRecords(next);
    setLocalRecords(next);
  }

  function savePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = validateInternHelpStaffFaq(draft);
    if (!checked.ok) {
      setLocalError(checked.error);
      setLocalNotice("");
      return;
    }
    const stamp = nowIso();
    const current = readLocalStaffInternHelpFaqRecords();
    let next = current;
    if (checked.value.id) {
      next = current.map((row) =>
        row.id === checked.value.id
          ? {
              ...row,
              ...checked.value,
              id: row.id,
              builtinId: checked.value.builtinId,
              status: "published",
              updatedAt: stamp,
            }
          : row,
      );
    } else if (checked.value.builtinId) {
      const existing = current.find((row) => row.builtinId === checked.value.builtinId);
      if (existing) {
        next = current.map((row) =>
          row.id === existing.id
            ? {
                ...row,
                ...checked.value,
                id: row.id,
                builtinId: checked.value.builtinId,
                status: "published",
                updatedAt: stamp,
              }
            : row,
        );
      } else {
        next = [
          {
            id: crypto.randomUUID(),
            builtinId: checked.value.builtinId,
            question: checked.value.question,
            answer: checked.value.answer,
            category: checked.value.category,
            articleSlug: checked.value.articleSlug,
            keywords: checked.value.keywords,
            status: "published",
            createdAt: stamp,
            updatedAt: stamp,
          },
          ...current,
        ];
      }
    } else {
      next = [
        {
          id: crypto.randomUUID(),
          builtinId: null,
          question: checked.value.question,
          answer: checked.value.answer,
          category: checked.value.category,
          articleSlug: checked.value.articleSlug,
          keywords: internHelpFaqKeywords(checked.value.question, draft.keywords),
          status: "published",
          createdAt: stamp,
          updatedAt: stamp,
        },
        ...current,
      ];
    }
    persistPreview(next);
    clearInternDraft(DRAFT_KEY);
    setDraft(EMPTY_DRAFT);
    setLocalError("");
    setLocalNotice("Saved. Interns can see this answer in Success Center.");
  }

  function setPreviewStatus(id: string, status: "published" | "archived") {
    const next = readLocalStaffInternHelpFaqRecords().map((row) =>
      row.id === id ? { ...row, status, updatedAt: nowIso() } : row,
    );
    persistPreview(next);
    setLocalNotice(
      status === "archived"
        ? "Hidden from interns. You can restore it later."
        : "Restored. Interns can see this answer again.",
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl min-w-0 space-y-5 px-3 pb-28 sm:px-5 lg:px-6 lg:pb-8">
      <DeskPageHero
        icon={<CircleHelp size={22} />}
        title="Intern Success Center"
        subtitle="Add or update the questions and answers interns see. Ava and Jason can both edit this list."
        quote="Clear answers. Fewer stuck moments."
      />

      {localNotice ? (
        <p className="rounded-2xl bg-[#F0FDF4] px-4 py-3 text-sm font-semibold text-[#166534]">{localNotice}</p>
      ) : null}
      {localError ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{localError}</p>
      ) : null}

      <form
        ref={formRef}
        action={preview ? undefined : saveInternHelpStaffFaq}
        onSubmit={preview ? savePreview : () => clearInternDraft(DRAFT_KEY)}
        className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-[#0F2744]">
            {draft.id || draft.builtinId ? "Edit answer" : "Add an answer"}
          </h2>
          <button
            type="button"
            onClick={startNew}
            className="min-h-11 rounded-full border border-slate-200 px-4 text-sm font-bold text-[#0F2744]"
          >
            New answer
          </button>
        </div>
        <p className="text-sm font-semibold leading-6 text-slate-600">
          Autosave keeps this draft on this device. Tap Save when the answer is ready for interns.
        </p>
        <input type="hidden" name="id" value={draft.id} />
        <input type="hidden" name="builtinId" value={draft.builtinId} />
        <label className="block text-sm font-bold text-[#0F2744]" htmlFor="staff-faq-question">
          Question
          <input
            id="staff-faq-question"
            name="question"
            value={draft.question}
            onChange={(event) => updateDraft({ question: event.target.value })}
            className="mt-1 min-h-12 w-full rounded-2xl border border-slate-200 px-3 text-sm font-semibold text-slate-950"
            maxLength={180}
            required
          />
        </label>
        <label className="block text-sm font-bold text-[#0F2744]" htmlFor="staff-faq-answer">
          Answer
          <textarea
            id="staff-faq-answer"
            name="answer"
            value={draft.answer}
            onChange={(event) => updateDraft({ answer: event.target.value })}
            className="mt-1 min-h-32 w-full rounded-2xl border border-slate-200 px-3 py-3 text-sm font-semibold leading-6 text-slate-950"
            maxLength={2000}
            required
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-bold text-[#0F2744]" htmlFor="staff-faq-category">
            Topic
            <select
              id="staff-faq-category"
              name="category"
              value={draft.category}
              onChange={(event) => updateDraft({ category: event.target.value })}
              className="mt-1 min-h-12 w-full rounded-2xl border border-slate-200 px-3 text-sm font-semibold text-slate-950"
            >
              {INTERN_HELP_FAQ_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold text-[#0F2744]" htmlFor="staff-faq-article">
            Related intern guide
            <select
              id="staff-faq-article"
              name="articleSlug"
              value={draft.articleSlug}
              onChange={(event) => updateDraft({ articleSlug: event.target.value })}
              className="mt-1 min-h-12 w-full rounded-2xl border border-slate-200 px-3 text-sm font-semibold text-slate-950"
            >
              {ARTICLES.map((article) => (
                <option key={article.slug} value={article.slug}>
                  {article.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm font-bold text-[#0F2744]" htmlFor="staff-faq-keywords">
          Extra search words
          <input
            id="staff-faq-keywords"
            name="keywords"
            value={draft.keywords}
            onChange={(event) => updateDraft({ keywords: event.target.value })}
            placeholder="Optional, such as SharePoint or draft"
            className="mt-1 min-h-12 w-full rounded-2xl border border-slate-200 px-3 text-sm font-semibold text-slate-950"
          />
        </label>
        <button
          type="submit"
          className="min-h-12 rounded-full bg-[#0D5C3A] px-5 text-sm font-black !text-white"
        >
          Save for interns
        </button>
      </form>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-black text-[#0F2744]">Answers you added</h2>
        {added.length ? (
          <ul className="mt-3 space-y-3">
            {added.map((row) => (
              <li key={row.id} className="rounded-2xl border border-slate-100 p-4">
                <p className="text-sm font-black text-slate-950">{row.question}</p>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">{row.answer}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft(draftFromRecord(row))}
                    className="min-h-11 rounded-full border border-slate-200 px-4 text-sm font-bold text-[#0F2744]"
                  >
                    Edit
                  </button>
                  {preview ? (
                    <button
                      type="button"
                      onClick={() => setPreviewStatus(row.id, "archived")}
                      className="min-h-11 rounded-full border border-slate-200 px-4 text-sm font-bold text-[#0F2744]"
                    >
                      Hide from interns
                    </button>
                  ) : (
                    <form action={setInternHelpStaffFaqStatus}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="status" value="archived" />
                      <button className="min-h-11 rounded-full border border-slate-200 px-4 text-sm font-bold text-[#0F2744]">
                        Hide from interns
                      </button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm font-semibold text-slate-600">No extra answers yet. Add one above.</p>
        )}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-black text-[#0F2744]">Built-in intern questions</h2>
        <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
          Edit a built-in answer if the wording needs to change. Interns keep the same question ranking.
        </p>
        <ul className="mt-3 space-y-3">
          {INTERN_HELP_FAQS.map((faq) => {
            const override = overrideByBuiltin.get(faq.id);
            return (
              <li key={faq.id} className="rounded-2xl border border-slate-100 p-4">
                <p className="text-sm font-black text-slate-950">{override?.question || faq.question}</p>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
                  {override?.answer || faq.answer}
                </p>
                {override ? (
                  <p className="mt-2 text-xs font-bold uppercase tracking-wide text-emerald-800">Updated by staff</p>
                ) : null}
                <button
                  type="button"
                  onClick={() => editBuiltin(faq.id)}
                  className="mt-3 min-h-11 rounded-full border border-slate-200 px-4 text-sm font-bold text-[#0F2744]"
                >
                  Edit
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {hidden.length ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-black text-[#0F2744]">Hidden answers</h2>
          <ul className="mt-3 space-y-3">
            {hidden.map((row) => (
              <li key={row.id} className="rounded-2xl border border-slate-100 p-4">
                <p className="text-sm font-black text-slate-950">{row.question}</p>
                {preview ? (
                  <button
                    type="button"
                    onClick={() => setPreviewStatus(row.id, "published")}
                    className="mt-3 min-h-11 rounded-full bg-[#0D5C3A] px-4 text-sm font-black !text-white"
                  >
                    Restore
                  </button>
                ) : (
                  <form action={setInternHelpStaffFaqStatus} className="mt-3">
                    <input type="hidden" name="id" value={row.id} />
                    <input type="hidden" name="status" value="published" />
                    <button className="min-h-11 rounded-full bg-[#0D5C3A] px-4 text-sm font-black !text-white">
                      Restore
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
