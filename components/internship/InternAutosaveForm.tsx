"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  applyInternDraft,
  clearInternDraft,
  internDraftHasContent,
  readInternDraft,
  serializeInternForm,
  writeInternDraft,
} from "@/lib/internship/intern-draft-storage";

type SaveState = "idle" | "saving" | "saved" | "local" | "error";

export default function InternAutosaveForm({
  storageKey,
  action,
  className,
  children,
  saveLabel = "Save",
  showSaveButton = true,
  saveName,
  saveValue,
  serverAutosave,
  disabled = false,
  encType,
}: {
  storageKey: string;
  action?: (formData: FormData) => void | Promise<void>;
  className?: string;
  children: ReactNode;
  saveLabel?: string;
  showSaveButton?: boolean;
  saveName?: string;
  saveValue?: string;
  serverAutosave?: {
    url: string;
    extra?: Record<string, string>;
  };
  disabled?: boolean;
  encType?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<number>(0);
  const [status, setStatus] = useState<SaveState>("idle");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const form = formRef.current;
    if (!form || disabled) return;
    const draft = readInternDraft(storageKey);
    if (draft && internDraftHasContent(draft)) {
      applyInternDraft(form, draft);
      void Promise.resolve().then(() => {
        setStatus("local");
        setDirty(true);
      });
    }
  }, [disabled, storageKey]);

  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function persist(form: HTMLFormElement, immediateServer: boolean) {
    const values = serializeInternForm(form);
    writeInternDraft(storageKey, values);
    setDirty(internDraftHasContent(values));
    if (!serverAutosave || disabled) {
      setStatus("local");
      return;
    }
    if (!immediateServer) {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const current = formRef.current;
        if (current) void persist(current, true);
      }, 1200);
      setStatus("saving");
      return;
    }
    setStatus("saving");
    try {
      const body = new FormData(form);
      for (const [name, value] of Object.entries(serverAutosave.extra || {})) {
        body.set(name, value);
      }
      const response = await fetch(serverAutosave.url, { method: "POST", body });
      if (!response.ok) throw new Error("save failed");
      setStatus("saved");
      setDirty(false);
    } catch {
      setStatus("local");
    }
  }

  function onInput(event: FormEvent<HTMLFormElement>) {
    if (disabled) return;
    void persist(event.currentTarget, false);
  }

  function onSubmit() {
    const form = formRef.current;
    if (form) writeInternDraft(storageKey, serializeInternForm(form));
    clearInternDraft(storageKey);
    setDirty(false);
  }

  const statusLabel =
    status === "saving"
      ? "Saving…"
      : status === "saved"
        ? "Saved"
        : status === "local"
          ? "Saved on this device"
          : status === "error"
            ? "Could not save"
            : "Autosave is on. Your typing is kept as you go.";

  return (
    <form
      ref={formRef}
      action={action}
      encType={encType}
      className={className}
      onInput={onInput}
      onChange={onInput}
      onSubmit={onSubmit}
    >
      {children}
      {disabled ? null : (
        <div className="flex flex-wrap items-center gap-3">
          {showSaveButton ? (
            saveName ? (
              <button
                type="submit"
                name={saveName}
                value={saveValue}
                formNoValidate
                className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-black text-slate-800"
              >
                {saveLabel}
              </button>
            ) : (
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-black text-slate-800"
                onClick={() => {
                  const form = formRef.current;
                  if (form) void persist(form, true);
                }}
              >
                {saveLabel}
              </button>
            )
          ) : null}
          <p role="status" className="text-xs font-semibold text-slate-600">
            {statusLabel}
          </p>
        </div>
      )}
    </form>
  );
}
