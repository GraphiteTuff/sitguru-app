"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import SitGuruLoadingMark from "@/components/sitguru/SitGuruLoadingMark";
import {
  classifyTapFeedback,
  tapFeedbackLifetime,
  type TapFeedbackIntent,
} from "@/lib/pawpulse/tap-feedback";

const PRIMARY_LOADING_SELECTOR = "[data-sitguru-portal-loading], [data-sitguru-action-loading]";

function hasVisiblePrimaryLoading() {
  return Array.from(document.querySelectorAll(PRIMARY_LOADING_SELECTOR)).some(
    (element) => element.getClientRects().length > 0,
  );
}

type VisiblePaw = {
  id: number;
  intent: TapFeedbackIntent;
};

/**
 * A single listener covers Admin HQ, Manager, Intern, Guru, Pet Parent,
 * Ambassador, public pages, and responsive mobile web views.
 *
 * Never prevents events, changes a button's disabled state, or marks an
 * operation successful. Existing PawPulse notices own real async outcomes.
 */
export default function GlobalTapPawFeedback() {
  const pathname = usePathname();
  const [paw, setPaw] = useState<VisiblePaw | null>(null);
  const id = useRef(0);
  const timer = useRef<number | null>(null);

  const clearPaw = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setPaw(null);
  }, []);

  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    setPaw(null);
  }

  useEffect(() => {
    const show = (intent: TapFeedbackIntent) => {
      // Real route or async-action feedback always takes priority over a tap acknowledgement.
      if (hasVisiblePrimaryLoading()) {
        clearPaw();
        return;
      }
      if (timer.current !== null) window.clearTimeout(timer.current);
      id.current += 1;
      setPaw({ id: id.current, intent });
      timer.current = window.setTimeout(() => {
        timer.current = null;
        setPaw(null);
      }, tapFeedbackLifetime(intent));
    };

    const onClick = (event: MouseEvent) => {
      const source = event.target;
      if (!(source instanceof Element)) return;

      const target = source.closest(
        'button, a[href], input[type="submit"], input[type="image"], input[type="button"], input[type="reset"], input[type="checkbox"], input[type="radio"], select, summary, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="menuitem"], [role="option"]',
      );
      if (!target) return;
      const disabled = target.matches(":disabled") ||
        Boolean(target.closest('[inert], [aria-disabled="true"], fieldset[disabled]'));
      const type = target instanceof HTMLButtonElement ? target.type
        : target instanceof HTMLInputElement ? target.type : target.getAttribute("type");
      const intent = classifyTapFeedback({
        tagName: target.tagName,
        role: target.getAttribute("role"),
        type,
        href: target.getAttribute("href"),
        target: target.getAttribute("target"),
        disabled,
        ariaDisabled: target.getAttribute("aria-disabled"),
        skip: Boolean(target.closest('[data-sitguru-no-click-feedback], [data-action-feedback="off"]')),
      });
      if (!intent) return;
      // Keep the normal click behavior; the centered loader never traps taps.
      show(intent);
    };

    const onSubmit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.matches('[data-sitguru-no-click-feedback], [data-action-feedback="off"]')) return;
      const submitter = event.submitter instanceof Element ? event.submitter : form;
      if (submitter.matches(":disabled")) return;
      // Also covers Enter-to-submit and React server actions with no button
      // click. Native validation failures do not dispatch the submit event.
      show("submit");
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    };
  }, [clearPaw]);

  useEffect(() => {
    if (!paw) return;
    const suppressTap = () => {
      if (hasVisiblePrimaryLoading()) clearPaw();
    };
    suppressTap();
    // Observe only while the tap overlay exists; stop as soon as the real loader mounts.
    const observer = new MutationObserver(suppressTap);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["data-sitguru-portal-loading", "data-sitguru-action-loading"] });
    return () => observer.disconnect();
  }, [paw, clearPaw]);

  return paw ? (
    <div
      key={paw.id}
      data-sitguru-tap-paw=""
      data-feedback-intent={paw.intent}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[250] grid place-items-center"
    >
      <div className="absolute inset-0 bg-[#0F2744]/10" />
      <SitGuruLoadingMark variant="overlay" />
    </div>
  ) : null;
}
