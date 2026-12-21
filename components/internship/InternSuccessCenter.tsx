"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CircleHelp, Search, Sparkles } from "lucide-react";
import InternGuideDownloads from "@/components/internship/InternGuideDownloads";
import InternHelpWatchVideos from "@/components/internship/InternHelpWatchVideos";
import {
  INTERN_HELP_ARTICLES,
  INTERN_HELP_CATEGORIES,
  internHelpByCategory,
  internHelpFeatured,
  searchInternHelpArticles,
} from "@/lib/internship/intern-help";
import {
  INTERN_HELP_FAQS,
  bestInternHelpFaqMatch,
  mergeInternHelpFaqCounts,
  searchInternHelpFaqs,
  topInternHelpFaqs,
  type InternHelpFaq,
  type InternHelpFaqCounts,
} from "@/lib/internship/intern-help-faqs";

const LOCAL_COUNT_KEY = "sitguru-intern-faq-counts";

function readLocalCounts(): InternHelpFaqCounts {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_COUNT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as InternHelpFaqCounts;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalCounts(counts: InternHelpFaqCounts) {
  try {
    window.localStorage.setItem(LOCAL_COUNT_KEY, JSON.stringify(counts));
  } catch {
    // Ranking still works for this visit if the browser blocks storage.
  }
}

export default function InternSuccessCenter({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [counts, setCounts] = useState<InternHelpFaqCounts>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [rankedFaqs, setRankedFaqs] = useState(() => topInternHelpFaqs({}, 10));
  const countedQueries = useRef(new Set<string>());
  const countedFaqs = useRef(new Set<string>());
  const countsRef = useRef<InternHelpFaqCounts>({});
  const countsLoaded = useRef(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const activeQuery = query.trim();
  countsRef.current = counts;

  useEffect(() => {
    const local = readLocalCounts();
    setCounts(local);
    setRankedFaqs(topInternHelpFaqs(local, 10));
    countsLoaded.current = true;
    void fetch("/api/internship/help-faqs", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { counts?: InternHelpFaqCounts } | null) => {
        if (!payload?.counts) return;
        setCounts((current) => mergeInternHelpFaqCounts(payload.counts || {}, current));
      })
      .catch(() => {
        // Local ranking still updates if the shared count table is not ready.
      });
  }, []);

  const matchedFaqs = useMemo(
    () => (activeQuery ? searchInternHelpFaqs(activeQuery, counts) : rankedFaqs),
    [activeQuery, counts, rankedFaqs],
  );

  useEffect(() => {
    if (!countsLoaded.current || activeQuery) return;
    const handle = window.setTimeout(() => {
      setRankedFaqs(topInternHelpFaqs(counts, 10));
    }, 450);
    return () => window.clearTimeout(handle);
  }, [activeQuery, counts]);
  const matchedArticles = useMemo(
    () => (activeQuery ? searchInternHelpArticles(activeQuery).slice(0, 8) : []),
    [activeQuery],
  );

  async function recordAsk(faqId: string) {
    if (countedFaqs.current.has(faqId)) return;
    countedFaqs.current.add(faqId);
    setCounts((current) => {
      const next = { ...current, [faqId]: (current[faqId] || 0) + 1 };
      writeLocalCounts(next);
      return next;
    });
    try {
      const response = await fetch("/api/internship/help-faqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ faqId }),
      });
      if (!response.ok) return;
      const payload = (await response.json()) as { counts?: InternHelpFaqCounts };
      if (payload.counts && Object.keys(payload.counts).length) {
        setCounts((current) => mergeInternHelpFaqCounts(payload.counts || {}, current));
      }
    } catch {
      // The local count already moved this question.
    }
  }

  useEffect(() => {
    if (activeQuery.length < 3) return;
    const handle = window.setTimeout(() => {
      const key = activeQuery.toLowerCase();
      if (countedQueries.current.has(key)) return;
      const match = bestInternHelpFaqMatch(activeQuery, countsRef.current);
      if (!match) return;
      countedQueries.current.add(key);
      void recordAsk(match.id);
    }, 700);
    return () => window.clearTimeout(handle);
  }, [activeQuery]);

  function openFaq(faq: InternHelpFaq) {
    setOpenId((current) => (current === faq.id ? null : faq.id));
    void recordAsk(faq.id);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col px-3 py-6 sm:px-5 sm:py-8">
      <section
        className="overflow-hidden rounded-3xl border border-emerald-200 p-5 shadow-sm sm:p-7"
        style={{ background: "linear-gradient(118deg,#d1fae5 0%,#e0f2fe 48%,#ede9fe 100%)" }}
      >
        <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-emerald-800">
          <Sparkles size={16} aria-hidden="true" />
          Intern Success Center
        </p>
        <h1 className="mt-3 text-[clamp(1.8rem,5vw,2.8rem)] font-black tracking-[-0.04em] text-slate-950">
          How can we help?
        </h1>
        <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-slate-700 sm:text-base">
          Search a question in your own words. The top 10 answers move up when
          more interns ask them, and quieter questions move down on their own.
        </p>
        <label className="relative mt-5 block" htmlFor="intern-success-search">
          <Search
            size={20}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-emerald-700"
          />
          <input
            id="intern-success-search"
            ref={searchRef}
            type="search"
            autoFocus
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try: save my work"
            className="min-h-14 w-full rounded-2xl border-2 border-emerald-200 bg-white py-3 pl-12 pr-4 text-base font-semibold text-slate-950 shadow-sm outline-none placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
          />
        </label>
        <p className="mt-2 text-xs font-semibold text-slate-600" aria-live="polite">
          {activeQuery
            ? matchedFaqs.length
              ? `Showing ${matchedFaqs.length} matching ${matchedFaqs.length === 1 ? "answer" : "answers"}`
              : "No matching questions yet. Try hours, save, check-in, or Ava."
            : "Open a question to read the answer. Asked questions rise automatically."}
        </p>
      </section>

      <section className="mt-6" aria-labelledby="intern-top-questions">
        <div className="flex items-center gap-2">
          <CircleHelp size={18} className="text-emerald-700" aria-hidden="true" />
          <h2 id="intern-top-questions" className="text-lg font-black text-slate-950">
            {activeQuery ? "Matching questions and answers" : "Top 10 questions and answers"}
          </h2>
        </div>
        <ol className="mt-3 space-y-2">
          {matchedFaqs.map((faq, index) => {
            const open = openId === faq.id || Boolean(activeQuery) || !activeQuery;
            return (
              <li key={faq.id} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => openFaq(faq)}
                  className="flex min-h-14 w-full items-start gap-3 px-4 py-3 text-left"
                  aria-expanded={open}
                >
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-black text-emerald-800">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black text-slate-950">{faq.question}</span>
                    <span className="mt-1 block text-xs font-semibold text-slate-500">
                      {faq.category}
                      {counts[faq.id] ? ` · Asked ${counts[faq.id]} ${counts[faq.id] === 1 ? "time" : "times"}` : ""}
                    </span>
                  </span>
                </button>
                {open ? (
                  <div className="border-t border-slate-100 px-4 py-3">
                    <p className="text-sm font-semibold leading-6 text-slate-700">{faq.answer}</p>
                    <Link
                      href={faq.href}
                      className="mt-3 inline-flex min-h-11 items-center text-sm font-black text-emerald-800 hover:underline"
                    >
                      Open the full guide →
                    </Link>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      {activeQuery && matchedArticles.length ? (
        <section className="mt-8" aria-labelledby="intern-matching-guides">
          <h2 id="intern-matching-guides" className="text-lg font-black text-slate-950">
            Matching guides
          </h2>
          <ul className="mt-3 space-y-2">
            {matchedArticles.map((article) => (
              <li key={article.slug}>
                <Link
                  href={article.href}
                  className="block rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm hover:border-emerald-300"
                >
                  <p className="text-sm font-black text-slate-950">{article.title}</p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">{article.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!activeQuery ? (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              ["1", "Search or open a question", "Type what you need, or tap one of the top 10 answers."],
              ["2", "Read the short answer", "Each answer tells you where to go and what to tap."],
              ["3", "Open the full guide", "Use the guide when you want screenshots and field meanings."],
            ].map(([step, title, detail]) => (
              <article key={step} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-black uppercase tracking-[0.14em] text-emerald-700">Step {step}</p>
                <h3 className="mt-2 text-sm font-black text-slate-950">{title}</h3>
                <p className="mt-2 text-xs font-semibold leading-5 text-slate-600">{detail}</p>
              </article>
            ))}
          </section>

          <section className="mt-8">
            <h2 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Start here</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {internHelpFeatured().map((item) => (
                <Link
                  key={item.slug}
                  href={item.href}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300"
                >
                  <p className="text-[10px] font-black uppercase tracking-[0.14em] text-emerald-700">{item.eyebrow}</p>
                  <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-slate-950">{item.title}</h3>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">{item.blurb}</p>
                </Link>
              ))}
            </div>
          </section>

          <div className="mt-8">
            <InternGuideDownloads />
          </div>
          <div className="mt-8">
            <InternHelpWatchVideos />
          </div>

          <section className="mt-10">
            <h2 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Browse by topic</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {INTERN_HELP_CATEGORIES.map((category) => (
                <a
                  key={category.id}
                  href={`#${category.id}`}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm hover:border-emerald-300"
                >
                  <h3 className="text-lg font-black text-slate-950">{category.title}</h3>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">{category.description}</p>
                </a>
              ))}
            </div>
          </section>

          <div className="mt-10">
            {INTERN_HELP_CATEGORIES.map((category) => {
              const articles = internHelpByCategory(category.category);
              return (
                <section key={category.id} id={category.id} className="mb-8 scroll-mt-28">
                  <h2 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">{category.title}</h2>
                  <ul className="mt-3 space-y-1">
                    {articles.map((article) => (
                      <li key={article.slug}>
                        <Link
                          href={article.href}
                          className="flex flex-col rounded-2xl px-3 py-3 hover:bg-white"
                        >
                          <span className="text-sm font-black text-slate-900">{article.title}</span>
                          <span className="mt-1 text-xs font-semibold leading-5 text-slate-500">{article.summary}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            <p className="px-3 text-xs font-semibold text-slate-400">
              {INTERN_HELP_FAQS.length} answers · {INTERN_HELP_ARTICLES.length} intern guides
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}
