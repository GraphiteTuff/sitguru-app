import Link from "next/link";

export function CommandCenterNav({ items }: {items: readonly {label: string; href: string}[]}) {
  return (
    <nav aria-label="Command Center sections" className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,145px),1fr))] gap-2 rounded-2xl border border-indigo-100 bg-white p-2 shadow-sm">
      {items.map(item => (
        <Link key={item.href} href={item.href} className="flex min-h-12 min-w-0 items-center justify-center break-words rounded-xl bg-slate-50 px-3 py-2 text-center text-sm font-bold !text-indigo-900 hover:bg-indigo-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-700">
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
