import Link from "next/link";
import GuruSuccessCenterClient from "./GuruSuccessCenterClient";
import { loadMergedHelpArticles } from "@/lib/help/load-articles";

export const dynamic = "force-dynamic";

export default async function GuruSuccessCenterPage() {
  const helpArticles = await loadMergedHelpArticles({ allPublished: true });
  return <><div className="mx-auto max-w-6xl px-4 pt-4"><Link href="/social-studio" className="inline-flex rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold !text-white">Open Social Studio</Link></div><GuruSuccessCenterClient helpArticles={helpArticles} /></>;
}
