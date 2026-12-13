"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";

type Option = { value: string; label: string; href: string };

/** One touch-friendly, native category picker instead of multiple rows of chips. */
export default function MessengerFilterSelect({
  value,
  options,
}: {
  value: string;
  options: Option[];
}) {
  const router = useRouter();
  const active = options.find(option => option.value === value);
  return (
    <label className="relative w-[42%] min-w-0 max-w-[10rem] shrink-0">
      <span className="sr-only">Filter conversations</span>
      <select value={active ? value : ""} onChange={event => {
        const next = options.find(option => option.value === event.target.value);
        if (next) router.push(next.href);
      }} className="h-11 w-full min-w-0 appearance-none truncate rounded-xl border border-emerald-200 bg-emerald-50 pl-2.5 pr-7 text-base font-semibold text-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
        {!active ? <option value="" disabled>Current filter</option> : null}
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-emerald-800" />
    </label>
  );
}
