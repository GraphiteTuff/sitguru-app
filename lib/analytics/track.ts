type TrackEventInput = {
  eventName: string;
  eventType?: string;
  role?: string;
  source?: string;
  pagePath?: string;
  guruId?: string;
  bookingId?: string;
  metadata?: Record<string, unknown>;
};

function getSessionId() {
  if (typeof window === "undefined") return "";

  const key = "sitguru_session_id";
  let existing: string | null = null;
  try { existing = window.localStorage.getItem(key); } catch { /* storage blocked */ }

  if (existing) return existing;

  const sessionId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  try { window.localStorage.setItem(key, sessionId); } catch { /* storage blocked */ }

  return sessionId;
}

export async function trackEvent(input: TrackEventInput) {
  try {
    await fetch("/api/analytics/track", {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        eventName: input.eventName,
        eventType: input.eventType || "",
        role: input.role || "",
        source: input.source || "",
        pagePath:
          input.pagePath ||
          (typeof window !== "undefined" ? window.location.pathname : ""),
        guruId: input.guruId || "",
        bookingId: input.bookingId || "",
        sessionId: getSessionId(),
        metadata: input.metadata || {},
      }),
    });
  } catch (error) {
    console.error("Unable to track analytics event:", error);
  }
}
