"use client";

import { useEffect, useState } from "react";

type ViewportBounds = { height: number; top: number; keyboardOpen: boolean };

export function useVisualViewportBounds(enabled = true) {
  const [bounds, setBounds] = useState<ViewportBounds | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const viewport = window.visualViewport;
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const height = Math.round(viewport?.height ?? window.innerHeight);
        const top = Math.round(viewport?.offsetTop ?? 0);
        const keyboardOpen = Boolean(viewport && viewport.scale === 1 &&
          window.innerHeight - height > 100);
        setBounds(previous => previous?.height === height && previous.top === top &&
          previous.keyboardOpen === keyboardOpen ? previous : { height, top, keyboardOpen });
      });
    };
    sync();
    viewport?.addEventListener("resize", sync);
    viewport?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", sync);
      viewport?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, [enabled]);
  return enabled ? bounds : null;
}
