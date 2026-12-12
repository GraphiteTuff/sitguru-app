import GuruSuccessCenterClient from "./GuruSuccessCenterClient";
import { loadMergedHelpArticles } from "@/lib/help/load-articles";

export const dynamic = "force-dynamic";

export default async function GuruSuccessCenterPage() {
  const helpArticles = await loadMergedHelpArticles({ allPublished: true });
  return <GuruSuccessCenterClient helpArticles={helpArticles} />;
}
