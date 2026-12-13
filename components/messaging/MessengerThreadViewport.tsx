"use client";

import type { CSSProperties, ReactNode } from "react";
import { useVisualViewportBounds } from "@/hooks/useVisualViewportBounds";

/** Keep the reply composer above mobile browser chrome and the keyboard. */
export default function MessengerThreadViewport({ children }: { children: ReactNode }) {
  const viewport = useVisualViewportBounds();
  const style = {
    "--messenger-height": viewport ? `${viewport.height}px` : "100dvh",
    "--messenger-top": viewport ? `${viewport.top}px` : "0px",
    "--messenger-safe-bottom": viewport?.keyboardOpen ? "0px" : "env(safe-area-inset-bottom, 0px)",
  } as CSSProperties;

  return (
    <main
      data-messenger-thread-viewport
      style={style}
      className="fixed inset-x-0 top-[var(--messenger-top)] z-30 flex h-[var(--messenger-height)] min-h-0 flex-col overflow-hidden bg-[#f7fcfa] text-slate-950 md:static md:h-auto md:min-h-dvh md:overflow-visible"
    >
      {children}
    </main>
  );
}
