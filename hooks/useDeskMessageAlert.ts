"use client";

import { useEffect, useState } from "react";
import { selectDeskMessageAlert, type DeskMessageAlert } from "@/lib/messaging/desk-alert";

export function useDeskMessageAlert(inboxPath: string, enabled = true, fixtureCount = 0): DeskMessageAlert {
  const [alert, setAlert] = useState<DeskMessageAlert>({ count: 0, href: inboxPath });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let request = 0;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      const sequence = ++request;
      try {
        const response = await fetch("/api/messaging/staff-inbox?summary=1", { cache: "no-store", credentials: "same-origin" });
        if (!response.ok) return;
        const inbox = await response.json();
        if (!Array.isArray(inbox.conversations)) return;
        const local = selectDeskMessageAlert(inboxPath, inbox.conversations);
        if (!active || sequence !== request) return;
        setAlert(local);
        if (local.count > 0) return;
        const global = await fetch("/api/messages/unread-alerts", { cache: "no-store", credentials: "same-origin" });
        if (!global.ok) return;
        const data = await global.json();
        if (active && sequence === request && data.userId && Array.isArray(data.alerts)) {
          setAlert(selectDeskMessageAlert(inboxPath, inbox.conversations, data.alerts, Number(data.unreadCount) || 0));
        }
      } catch { /* Keep the last successfully resolved message state. */ }
    };
    void refresh();
    const interval = window.setInterval(() => void refresh(), 12000);
    const onRefresh = () => { void refresh(); };
    window.addEventListener("focus", onRefresh);
    window.addEventListener("sitguru:messages-refresh", onRefresh);
    document.addEventListener("visibilitychange", onRefresh);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("sitguru:messages-refresh", onRefresh);
      document.removeEventListener("visibilitychange", onRefresh);
    };
  }, [enabled, inboxPath]);
  return enabled ? alert : { count: fixtureCount, href: inboxPath };
}
