"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export default function InternHelpSearchBar({
  variant = "hero",
  autoFocus = false,
}: {
  variant?: "hero" | "header";
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const isHero = variant === "hero";

  return (
    <form
      className={`relative w-full ${isHero ? "max-w-2xl" : "max-w-xl"}`}
      onSubmit={(event) => {
        event.preventDefault();
        const next = query.trim();
        router.push(next ? `/intern/help?q=${encodeURIComponent(next)}` : "/intern/help");
      }}
    >
      <label className="sr-only" htmlFor={`help-search-${variant}`}>
        Search intern Success Center
      </label>
      <div
        className={[
          "flex items-center gap-3 border bg-white shadow-sm transition focus-within:border-emerald-500 focus-within:shadow-md",
          isHero
            ? "rounded-full border-slate-200 px-5 py-4"
            : "rounded-2xl border-slate-200 px-3.5 py-2.5",
        ].join(" ")}
      >
        <Search
          className={`shrink-0 text-slate-400 ${isHero ? "h-5 w-5" : "h-4 w-4"}`}
          aria-hidden="true"
        />
        <input
          id={`help-search-${variant}`}
          value={query}
          autoFocus={autoFocus}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={
            variant === "header"
              ? "Search intern questions…"
              : "Search intern questions and answers…"
          }
          autoComplete="off"
          enterKeyHint="search"
          className={[
            "w-full bg-transparent font-semibold text-slate-900 outline-none placeholder:text-slate-400",
            isHero ? "text-base sm:text-lg" : "text-sm",
          ].join(" ")}
        />
      </div>
    </form>
  );
}
