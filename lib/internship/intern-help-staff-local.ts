import {
  internHelpFaqFromStaffRecord,
  type InternHelpStaffFaqRecord,
} from "@/lib/internship/intern-help-staff";
import type { InternHelpFaq } from "@/lib/internship/intern-help-faqs";

export const STAFF_INTERN_HELP_FAQ_LOCAL_KEY = "sitguru-intern-staff-faqs";

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedRecords: InternHelpStaffFaqRecord[] = [];
const EMPTY_RECORDS: InternHelpStaffFaqRecord[] = [];
let watchingStorage = false;

function emit() {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  if (event.key && event.key !== STAFF_INTERN_HELP_FAQ_LOCAL_KEY) return;
  cachedRaw = null;
  emit();
}

export function subscribeStaffInternHelpFaqs(listener: () => void) {
  listeners.add(listener);
  if (typeof window !== "undefined" && !watchingStorage) {
    window.addEventListener("storage", onStorage);
    watchingStorage = true;
  }
  return () => {
    listeners.delete(listener);
  };
}

function parseRecords(raw: string | null): InternHelpStaffFaqRecord[] {
  if (!raw) return EMPTY_RECORDS;
  try {
    const parsed = JSON.parse(raw) as InternHelpStaffFaqRecord[];
    if (!Array.isArray(parsed)) return EMPTY_RECORDS;
    return parsed.filter((row) => row && typeof row.id === "string" && typeof row.question === "string");
  } catch {
    return EMPTY_RECORDS;
  }
}

export function readLocalStaffInternHelpFaqRecords(): InternHelpStaffFaqRecord[] {
  if (typeof window === "undefined") return EMPTY_RECORDS;
  try {
    const raw = window.localStorage.getItem(STAFF_INTERN_HELP_FAQ_LOCAL_KEY);
    if (raw === cachedRaw) return cachedRecords;
    cachedRaw = raw;
    cachedRecords = parseRecords(raw);
    return cachedRecords;
  } catch {
    return EMPTY_RECORDS;
  }
}

export function getLocalStaffInternHelpFaqSnapshot() {
  return readLocalStaffInternHelpFaqRecords();
}

export function getServerStaffInternHelpFaqSnapshot() {
  return EMPTY_RECORDS;
}

export function writeLocalStaffInternHelpFaqRecords(records: InternHelpStaffFaqRecord[]) {
  try {
    const raw = JSON.stringify(records);
    window.localStorage.setItem(STAFF_INTERN_HELP_FAQ_LOCAL_KEY, raw);
    cachedRaw = raw;
    cachedRecords = records;
    emit();
  } catch {
    // Preview still works for this visit if the browser blocks storage.
  }
}

export function publishedLocalStaffInternHelpFaqs(): InternHelpFaq[] {
  return readLocalStaffInternHelpFaqRecords()
    .filter((row) => row.status === "published")
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .map(internHelpFaqFromStaffRecord);
}
