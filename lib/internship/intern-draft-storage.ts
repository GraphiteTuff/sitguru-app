export type InternDraftValues = Record<string, string | string[]>;

const PREFIX = "sitguru-intern-draft:";
const SKIP_TYPES = new Set(["hidden", "file", "password", "submit", "button", "reset", "image"]);

export function internDraftStorageKey(parts: Array<string | null | undefined>) {
  return PREFIX + parts.map((part) => String(part || "").trim()).filter(Boolean).join(":");
}

function fieldType(field: Element) {
  return field instanceof HTMLInputElement ? field.type : "";
}

export function serializeInternForm(form: HTMLFormElement): InternDraftValues {
  const values: InternDraftValues = {};
  const fields = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "input[name], textarea[name], select[name]",
  );
  fields.forEach((field) => {
    const name = field.name;
    if (!name || name === "intent" || SKIP_TYPES.has(fieldType(field))) return;
    if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")) {
      if (!field.checked) return;
      const current = values[name];
      if (current == null) values[name] = field.value;
      else if (Array.isArray(current)) current.push(field.value);
      else values[name] = [current, field.value];
      return;
    }
    const value = field.value;
    const current = values[name];
    if (current == null) values[name] = value;
    else if (Array.isArray(current)) current.push(value);
    else values[name] = [current, value];
  });
  return values;
}

export function internDraftHasContent(values: InternDraftValues) {
  return Object.values(values).some((value) =>
    Array.isArray(value) ? value.some((item) => item.trim()) : Boolean(String(value || "").trim()),
  );
}

export function readInternDraft(key: string): InternDraftValues | null {
  if (typeof window === "undefined" || !key) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { values?: InternDraftValues };
    return parsed?.values && typeof parsed.values === "object" ? parsed.values : null;
  } catch {
    return null;
  }
}

export function writeInternDraft(key: string, values: InternDraftValues) {
  if (typeof window === "undefined" || !key) return;
  try {
    window.localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), values }));
  } catch {
    // Private mode or quota should not block typing.
  }
}

export function clearInternDraft(key: string) {
  if (typeof window === "undefined" || !key) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}

export function applyInternDraft(form: HTMLFormElement, values: InternDraftValues) {
  for (const [name, raw] of Object.entries(values)) {
    const fields = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      `[name="${CSS.escape(name)}"]`,
    );
    const list = Array.isArray(raw) ? raw : [raw];
    fields.forEach((field, index) => {
      if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")) {
        field.checked = list.includes(field.value);
        return;
      }
      if (field instanceof HTMLInputElement && SKIP_TYPES.has(field.type)) return;
      const next = list[index] ?? list[0] ?? "";
      field.value = next;
    });
  }
}
