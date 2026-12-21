"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CircleHelp, MessageCircle, Search, Sparkles, X } from "lucide-react";
import InternGuideDownloads from "@/components/internship/InternGuideDownloads";
import InternHelpWatchVideos from "@/components/internship/InternHelpWatchVideos";
import {
  INTERN_HELP_ARTICLES,
  INTERN_HELP_CATEGORIES,
  INTERN_HELP_INBOX,
  internHelpByCategory,
  internHelpFeatured,
  searchInternHelpArticles,
} from "@/lib/internship/intern-help";
import {
  bestInternHelpFaqMatch,
  mergeInternHelpFaqCatalog,
  mergeInternHelpFaqCounts,
  searchInternHelpFaqs,
  topInternHelpFaqs,
  type InternHelpFaq,
  type InternHelpFaqCounts,
} from "@/lib/internship/intern-help-faqs";
import {
  getLocalStaffInternHelpFaqSnapshot,
  getServerStaffInternHelpFaqSnapshot,
  subscribeStaffInternHelpFaqs,
} from "@/lib/internship/intern-help-staff-local";
import { publishedInternHelpStaffFaqs } from "@/lib/internship/intern-help-staff";

const LOCAL_COUNT_KEY = "sitguru-intern-faq-counts";
const EMPTY_COUNTS: InternHelpFaqCounts = {};
let cachedCountRaw: string | null = null;
let cachedCounts: InternHelpFaqCounts = EMPTY_COUNTS;
const countListeners = new Set<() => void>();
const QUICK_SEARCHES = [
  "Save my work",
  "Hours",
  "Check-in",
  "Assignment",
  "Message Ava",
  "Microsoft 365",
] as const;
const PAGE_JUMPS = [
  { href: "#intern-top-questions", label: "Top questions" },
  { href: "#intern-start-here", label: "Start here" },
  { href: "#intern-topics", label: "Topics" },
  { href: "#intern-guides", label: "Guides" },
] as const;

function parseLocalCounts(raw: string | null): InternHelpFaqCounts {
  if (!raw) return EMPTY_COUNTS;
  try {
    const parsed = JSON.parse(raw) as InternHelpFaqCounts;
    return parsed && typeof parsed === "object" ? parsed : EMPTY_COUNTS;
  } catch {
    return EMPTY_COUNTS;
  }
}

function readLocalCounts(): InternHelpFaqCounts {
  if (typeof window === "undefined") return EMPTY_COUNTS;
  try {
    const raw = window.localStorage.getItem(LOCAL_COUNT_KEY);
    if (raw === cachedCountRaw) return cachedCounts;
    cachedCountRaw = raw;
    cachedCounts = parseLocalCounts(raw);
    return cachedCounts;
  } catch {
    return EMPTY_COUNTS;
  }
}

function subscribeLocalCounts(listener: () => void) {
  countListeners.add(listener);
  return () => {
    countListeners.delete(listener);
  };
}

function emitLocalCounts() {
  for (const listener of countListeners) listener();
}

function getServerCountSnapshot() {
  return EMPTY_COUNTS;
}

function previewAnswer(answer: string) {
  if (answer.length <= 92) return answer;
  const cut = answer.slice(0, 92);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function writeLocalCounts(counts: InternHelpFaqCounts) {
  try {
    const raw = JSON.stringify(counts);
    window.localStorage.setItem(LOCAL_COUNT_KEY, raw);
    cachedCountRaw = raw;
    cachedCounts = counts;
    emitLocalCounts();
  } catch {
    // Ranking still works for this visit if the browser blocks storage.
  }
}

export default function InternSuccessCenter({
  initialQuery = "",
  staffFaqs = [],
  previewStaffFaqs = false,
}: {
  initialQuery?: string;
  staffFaqs?: InternHelpFaq[];
  previewStaffFaqs?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const localCounts = useSyncExternalStore(
    subscribeLocalCounts,
    readLocalCounts,
    getServerCountSnapshot,
  );
  const localStaffRecords = useSyncExternalStore(
    subscribeStaffInternHelpFaqs,
    getLocalStaffInternHelpFaqSnapshot,
    getServerStaffInternHelpFaqSnapshot,
  );
  const [remoteCounts, setRemoteCounts] = useState<InternHelpFaqCounts>({});
  const [liveStaffFaqs, setLiveStaffFaqs] = useState(staffFaqs);
  const [openId, setOpenId] = useState<string | null>(null);
  const extraFaqs = previewStaffFaqs
    ? publishedInternHelpStaffFaqs(localStaffRecords)
    : liveStaffFaqs;
  const catalog = useMemo(() => mergeInternHelpFaqCatalog(extraFaqs), [extraFaqs]);
  const counts = useMemo(
    () => mergeInternHelpFaqCounts(remoteCounts, localCounts),
    [localCounts, remoteCounts],
  );
  const [rankedFaqs, setRankedFaqs] = useState(() => topInternHelpFaqs({}, 10, catalog));
  const countedQueries = useRef(new Set<string>());
  const countedFaqs = useRef(new Set<string>());
  const countsRef = useRef<InternHelpFaqCounts>({});
  const catalogRef = useRef(catalog);
  const countsLoaded = useRef(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const activeQuery = query.trim();
  const recentStaffFaqs = extraFaqs.filter((faq) => faq.id.startsWith("staff:")).slice(0, 5);

  useEffect(() => {
    countsRef.current = counts;
    catalogRef.current = catalog;
  }, [catalog, counts]);

  useEffect(() => {
    countsLoaded.current = true;
    void fetch("/api/internship/help-faqs", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { counts?: InternHelpFaqCounts; faqs?: InternHelpFaq[] } | null) => {
        if (payload?.counts) setRemoteCounts(payload.counts);
        if (!previewStaffFaqs && payload?.faqs) setLiveStaffFaqs(payload.faqs);
      })
      .catch(() => {
        // Local ranking still updates if the shared count table is not ready.
      });
  }, [previewStaffFaqs]);

  const matchedFaqs = useMemo(
    () => (activeQuery ? searchInternHelpFaqs(activeQuery, counts, catalog) : rankedFaqs),
    [activeQuery, catalog, counts, rankedFaqs],
  );
  const bestMatch = activeQuery ? matchedFaqs[0] || null : null;

  useEffect(() => {
    if (!countsLoaded.current || activeQuery) return;
    const handle = window.setTimeout(() => {
      setRankedFaqs(topInternHelpFaqs(counts, 10, catalog));
    }, 1000);
    return () => window.clearTimeout(handle);
  }, [activeQuery, catalog, counts]);

  const matchedArticles = useMemo(
    () => (activeQuery ? searchInternHelpArticles(activeQuery).slice(0, 8) : []),
    [activeQuery],
  );

  async function recordAsk(faqId: string) {
    if (countedFaqs.current.has(faqId)) return;
    countedFaqs.current.add(faqId);
    writeLocalCounts({
      ...readLocalCounts(),
      [faqId]: (readLocalCounts()[faqId] || 0) + 1,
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
        setRemoteCounts(payload.counts);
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
      const match = bestInternHelpFaqMatch(activeQuery, countsRef.current, catalogRef.current);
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

  function askQuick(next: string) {
    setQuery(next);
    setOpenId(null);
    searchRef.current?.focus();
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col px-3 py-5 sm:px-5 sm:py-8">
      <section
        className="overflow-hidden rounded-3xl border border-emerald-200 p-4 shadow-sm sm:p-7"
        style={{ background: "linear-gradient(118deg,#d1fae5 0%,#e0f2fe 48%,#ede9fe 100%)" }}
      >
        <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-emerald-800">
          <Sparkles size={16} aria-hidden="true" />
          Intern Success Center
        </p>
        <h1 className="mt-3 text-[clamp(1.8rem,6vw,3rem)] font-black tracking-[-0.05em] text-slate-950">
          How can we help?
        </h1>
        <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-slate-700 sm:text-base">
          Search intern questions the same way as SitGuru Help. Results appear as
          you type. The top 10 answers move up when more interns ask them.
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
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
                setOpenId(null);
              }
            }}
            placeholder="Search a question"
            className="min-h-14 w-full rounded-2xl border-2 border-emerald-200 bg-white py-3 pl-12 pr-12 text-base font-semibold text-slate-950 shadow-sm outline-none placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear Success Center search"
              onClick={() => {
                setQuery("");
                setOpenId(null);
                searchRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          ) : null}
        </label>
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Popular intern searches">
          {QUICK_SEARCHES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => askQuick(item)}
              className="min-h-11 rounded-full border border-emerald-200 bg-white px-3 text-xs font-black text-emerald-900 hover:bg-emerald-50"
            >
              {item}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs font-semibold text-slate-600" aria-live="polite">
          {activeQuery
            ? matchedFaqs.length
              ? `Showing ${matchedFaqs.length} matching ${matchedFaqs.length === 1 ? "answer" : "answers"}`
              : "No matching questions yet. Try save, hours, check-in, or Ava."
            : "Tap a question to open the full answer. Asked questions rise automatically."}
        </p>
      </section>

      {!activeQuery ? (
        <nav
          aria-label="On this page"
          className="mt-4 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
        >
          <span className="w-full px-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
            Quick jump
          </span>
          {(recentStaffFaqs.length
            ? [{ href: "#intern-recent-answers", label: "New answers" }, ...PAGE_JUMPS]
            : PAGE_JUMPS
          ).map((jump) => (
            <a
              key={jump.href}
              href={jump.href}
              className="inline-flex min-h-11 items-center rounded-full border border-emerald-100 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
            >
              {jump.label}
            </a>
          ))}
        </nav>
      ) : null}

      {bestMatch ? (
        <section
          aria-label="Best matching answer"
          className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5"
        >
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-emerald-800">
            Best matching answer
          </p>
          <h2 className="mt-2 text-lg font-black text-slate-950">{bestMatch.question}</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-700">{bestMatch.answer}</p>
          <Link
            href={bestMatch.href}
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white"
          >
            Open the full guide →
          </Link>
        </section>
      ) : null}

      <section className="mt-6 scroll-mt-32" id="intern-top-questions" aria-labelledby="intern-top-questions-title">
        <div className="flex items-center gap-2">
          <CircleHelp size={18} className="text-emerald-700" aria-hidden="true" />
          <h2 id="intern-top-questions-title" className="text-lg font-black text-slate-950">
            {activeQuery ? "Matching questions and answers" : "Top 10 questions and answers"}
          </h2>
        </div>
        {matchedFaqs.length ? (
          <ol className="mt-3 space-y-2">
            {matchedFaqs.map((faq, index) => {
              const open = openId === faq.id || Boolean(activeQuery);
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
                      {!open ? (
                        <span className="mt-2 block text-sm font-semibold leading-6 text-slate-600">
                          {previewAnswer(faq.answer)}
                        </span>
                      ) : null}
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
        ) : (
          <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" role="status">
            <h3 className="text-base font-black text-slate-950">We couldn’t find that question.</h3>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
              Try a short phrase such as save, hours, check-in, assignment, or Ava.
              You can also message Ava if the answer is not here.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                className="min-h-11 rounded-xl bg-[#0D5C3A] px-4 text-xs font-black !text-white"
              >
                Clear search and browse
              </button>
              <Link
                href="/intern/messages"
                className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-4 text-xs font-black text-slate-800"
              >
                Message Ava
              </Link>
            </div>
          </div>
        )}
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
                  className="flex min-h-14 flex-col rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm hover:border-emerald-300 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span>
                    <span className="block text-sm font-black text-slate-950">{article.title}</span>
                    <span className="mt-1 block text-xs font-semibold leading-5 text-slate-500">{article.summary}</span>
                  </span>
                  <span className="mt-2 shrink-0 text-xs font-bold text-slate-500 sm:mt-0 sm:ml-4">
                    {article.category}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!activeQuery && recentStaffFaqs.length ? (
        <section className="mt-8 scroll-mt-32" id="intern-recent-answers" aria-labelledby="intern-recent-answers-title">
          <h2 id="intern-recent-answers-title" className="text-lg font-black text-slate-950">
            Recently added answers
          </h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
            Ava and SitGuru add these when interns need a new answer.
          </p>
          <ul className="mt-3 space-y-2">
            {recentStaffFaqs.map((faq) => (
              <li key={faq.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-sm font-black text-slate-950">{faq.question}</p>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-700">{faq.answer}</p>
                <Link
                  href={faq.href}
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-black text-emerald-800 hover:underline"
                >
                  Open the full guide →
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
              ["1", "Search or tap a topic", "Type a question, or use a quick search such as Hours."],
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

          <section className="mt-8 scroll-mt-32" id="intern-start-here">
            <h2 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Start here</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {internHelpFeatured().map((item) => (
                <Link
                  key={item.slug}
                  href={item.href}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
                >
                  <p className="text-[10px] font-black uppercase tracking-[0.14em] text-emerald-700">{item.eyebrow}</p>
                  <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-slate-950">{item.title}</h3>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">{item.blurb}</p>
                  <p className="mt-3 text-sm font-black text-emerald-800">Open guide →</p>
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

          <section className="mt-10 scroll-mt-32" id="intern-topics">
            <h2 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">Browse by topic</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {INTERN_HELP_CATEGORIES.map((category) => (
                <a
                  key={category.id}
                  href={`#${category.id}`}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
                >
                  <p className="text-[10px] font-black uppercase tracking-[0.14em] text-emerald-700">Category</p>
                  <h3 className="mt-2 text-lg font-black tracking-[-0.03em] text-slate-950">{category.title}</h3>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">{category.description}</p>
                  <p className="mt-3 text-sm font-black text-emerald-800">Browse →</p>
                </a>
              ))}
            </div>
          </section>

          <div className="mt-10 scroll-mt-32" id="intern-guides">
            <h2 className="text-sm font-black uppercase tracking-[0.14em] text-slate-400">
              All intern guides ({INTERN_HELP_ARTICLES.length})
            </h2>
            {INTERN_HELP_CATEGORIES.map((category) => {
              const articles = internHelpByCategory(category.category);
              return (
                <section key={category.id} id={category.id} className="mt-6 scroll-mt-28">
                  <h3 className="text-sm font-black text-slate-700">{category.title}</h3>
                  <ul className="mt-2 space-y-1">
                    {articles.map((article) => (
                      <li key={article.slug}>
                        <Link
                          href={article.href}
                          className="flex min-h-14 flex-col rounded-2xl border border-transparent px-3 py-3 transition hover:border-emerald-100 hover:bg-white sm:flex-row sm:items-center sm:justify-between"
                        >
                          <span className="text-sm font-black text-slate-900">{article.title}</span>
                          <span className="mt-1 shrink-0 text-xs font-bold text-slate-500 sm:mt-0 sm:ml-4">
                            {article.category}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            <p className="px-3 text-xs font-semibold text-slate-400">
              {catalog.length} answers · {INTERN_HELP_ARTICLES.length} intern guides
            </p>
          </div>
        </>
      ) : null}

      <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-emerald-100 bg-emerald-50/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="text-base font-black text-emerald-950">Still stuck?</h2>
          <p className="mt-1 text-sm font-semibold leading-6 text-emerald-950">
            Message Ava in SitGuru, or email {INTERN_HELP_INBOX}. Save your draft before you leave the page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/intern/messages"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D5C3A] px-4 text-sm font-black !text-white"
          >
            <MessageCircle size={16} aria-hidden="true" />
            Message Ava
          </Link>
          <a
            href={`mailto:${INTERN_HELP_INBOX}`}
            className="inline-flex min-h-11 items-center rounded-xl border border-emerald-200 bg-white px-4 text-sm font-black text-emerald-950"
          >
            Email intern help
          </a>
        </div>
      </section>
    </div>
  );
}
