import type { SupabaseClient } from "@supabase/supabase-js";

export type AccountPushPreferences = {
  liveWalkUpdates: boolean;
  chatMediaActivity: boolean;
  financialTransactions: boolean;
};

export function readAccountPushPreferences(row: Record<string, unknown> | null | undefined): AccountPushPreferences {
  const read = (...keys: string[]) => {
    for (const key of keys) {
      const value = row?.[key];
      if (value === true || value === "true" || value === 1 || value === "1") return true;
      if (value === false || value === "false" || value === 0 || value === "0") return false;
    }
    return true;
  };
  return {
    liveWalkUpdates: read("liveWalkUpdates", "live_walk_updates", "pawreport_alerts"),
    chatMediaActivity: read("chatMediaActivity", "chat_media_activity", "message_alerts"),
    financialTransactions: read("financialTransactions", "financial_transactions", "payment_alerts"),
  };
}

/** Shared read path for web/mobile settings and optional push delivery. */
export async function loadAccountPushPreferences(admin: SupabaseClient, userId: string, metadata: unknown) {
  const row = metadata && typeof metadata === "object" ? metadata as Record<string, unknown> : null;
  if (row && ["liveWalkUpdates", "chatMediaActivity", "financialTransactions"].every(key => typeof row[key] === "boolean")) {
    return readAccountPushPreferences(row);
  }
  for (const table of ["notification_preferences", "user_notification_preferences"]) {
    const result = await admin.from(table).select("*").eq("user_id", userId).maybeSingle();
    if (!result.error && result.data) return readAccountPushPreferences(result.data);
  }
  return readAccountPushPreferences(row);
}

/** Only classify recognized optional events. Unknown, security and safety notices are unaffected. */
export function optionalPushCategory(type: unknown, channel: unknown): keyof AccountPushPreferences | null {
  const event = typeof type === "string" ? type.toLowerCase() : "";
  if (/(security|safety|emergency|fraud|incident|urgent)/.test(event)) return null;
  if (/^(payment|payout|tip|referral|commission|transaction)(_|$)/.test(event)) return "financialTransactions";
  if (/^(message|chat|media)(_|$)/.test(event) || channel === "sitguru-messages") return "chatMediaActivity";
  if (/^(booking|pawreport|walk|care)(_|$)/.test(event)) return "liveWalkUpdates";
  return null;
}
