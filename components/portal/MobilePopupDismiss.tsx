"use client";

import { useRef } from "react";
import { X } from "lucide-react";

/**
 * Shared mobile sheet dismissal affordance. The large button hit area is
 * independent of the visible grab bar. Only the handle captures a downward
 * swipe, so scrollable menu contents retain their normal touch behavior.
 * Consumers own open state and any unsaved-change confirmation.
 */
export default function MobilePopupDismiss({
  onClose,
  showClose = true,
  disabled = false,
  label = "Close pop-up",
}: {
  onClose: () => void;
  showClose?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  return (
    <div className="sticky top-0 z-10 grid min-h-11 shrink-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center bg-white">
      <span aria-hidden="true" />
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        title={disabled ? "Please finish the current action first" : "Tap or swipe down to close"}
        className="flex min-h-11 w-full touch-none cursor-grab items-center justify-center rounded-xl active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
        onPointerDown={(event) => {
          if (disabled || !event.isPrimary || event.button !== 0) return;
          suppressClick.current = false;
          gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={(event) => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId) return;
          gesture.current = null;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          suppressClick.current = Math.abs(dx) > 10 || Math.abs(dy) > 10;
          if (!disabled && dy >= 48 && dy > Math.abs(dx)) onClose();
        }}
        onPointerCancel={() => {
          gesture.current = null;
          suppressClick.current = true;
        }}
        onLostPointerCapture={() => {
          gesture.current = null;
        }}
        onClick={(event) => {
          if (!disabled && (event.detail === 0 || !suppressClick.current)) onClose();
          suppressClick.current = false;
        }}
      >
        <span aria-hidden="true" className="h-1.5 w-11 rounded-full bg-slate-400" />
      </button>
      {showClose ? (
        <button
          type="button"
          aria-label={label}
          title={label}
          disabled={disabled}
          onClick={onClose}
          className="grid h-11 w-11 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : <span aria-hidden="true" />}
    </div>
  );
}
