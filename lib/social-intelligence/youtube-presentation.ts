import type { AutoSyncEntry } from "./sync-all-policy";

/** A provider import can succeed even when a selected publication window is empty. */
export function youtubeImportPresentation(auto: AutoSyncEntry | undefined, periodCount: number) {
  const verified = Boolean(auto?.lastSuccessAt && auto.posts !== null &&
    (auto.status === "synced" || auto.status === "partial" || auto.status === "recent"));
  if (verified) return {
    text: "YouTube imported", tone: "good" as const, importUnavailable: false,
    detail: periodCount > 0
      ? "Official YouTube videos imported. Public views, likes and comments appear when supplied by the Data API."
      : "Official YouTube import verified. No videos match this reporting period and filters; choose 365 days for older videos.",
  };
  if (periodCount > 0) return {
    text: "Videos cataloged", tone: "warning" as const, importUnavailable: false,
    detail: "Previously recorded YouTube videos are available; the latest provider import is not verified.",
  };
  return {
    text: "Video import not verified", tone: "neutral" as const, importUnavailable: true,
    detail: "A subscriber connection alone does not verify video imports. Await a successful YouTube Data API sync.",
  };
}
