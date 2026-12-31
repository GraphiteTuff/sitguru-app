import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getReferralReportingEpoch, resolveReferralPeriod, type ReferralReportingPeriod } from "@/lib/referrals/reporting-epoch";

export type Partner = {
  id: string; owner_user_id: string | null; business_name: string | null;
  referral_code: string | null; slug: string | null; status: string | null;
  website: string | null; city: string | null; state: string | null;
};
const matchDate = (value: unknown, start: number) => {
  const timestamp = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(timestamp) && timestamp >= start;
};
type Row = Record<string, unknown>;

// Call only after verifying ownership or authorized staff access.
export async function loadPartnerPerformance(partner: Partner, requestedPeriod?: string) {
  const epoch = await getReferralReportingEpoch();
  const period: ReferralReportingPeriod = requestedPeriod === "history" ? "history" :
    requestedPeriod === "7" ? "7" : requestedPeriod === "30" ? "30" :
    requestedPeriod === "90" ? "90" : "since_reset";
  const start = resolveReferralPeriod(epoch, period);
  const since = start ? Date.parse(start) : 0;
  const code = String(partner.referral_code || "").trim();
  const registryResult = await supabaseAdmin.from("referral_codes").select("id,code").eq("partner_id", partner.id).eq("status", "active").limit(10);
  // ILIKE accepts wildcard characters (including PostgREST's * alias). Never
  // use a stored code as a pattern unless it is literal and unambiguously owned.
  const literalCode = /^[a-z0-9-]{1,100}$/i.test(code);
  const matchingRegistry = literalCode ? await supabaseAdmin.from("referral_codes")
    .select("partner_id").ilike("code", code).limit(2) : null;
  const codeVerified = Boolean(literalCode && !registryResult.error &&
    (registryResult.data || []).some(row=>String(row.code).toLowerCase()===code.toLowerCase()) &&
    matchingRegistry && !matchingRegistry.error && matchingRegistry.data?.length===1 &&
    matchingRegistry.data[0].partner_id===partner.id);
  const [eventResult, campaignResult, rewardResult, relationshipResult, signupEventResult, bookingResult] = await Promise.all([
    supabaseAdmin.from("partner_tracking_events").select("id,event_type,event_source,event_medium,created_at")
      .eq("partner_id", partner.id).order("created_at", { ascending: false }).limit(4000),
    supabaseAdmin.from("partner_campaigns").select("id,status").eq("partner_id", partner.id).limit(200),
    supabaseAdmin.from("partner_rewards").select("id,reward_amount,status").eq("partner_id", partner.id).limit(1000),
    codeVerified ? supabaseAdmin.from("pawperks_referral_relationships").select("id,signup_at,first_booking_at,referred_user_id")
      .ilike("referral_code", code).limit(1000) : Promise.resolve({ data: [], error: null }),
    codeVerified ? supabaseAdmin.from("pawperks_referral_events").select("id,event_type,occurred_at,referred_user_id")
      .ilike("submitted_code", code).eq("event_type", "signup_capture").limit(1000) : Promise.resolve({ data: [], error: null }),
    codeVerified ? supabaseAdmin.from("growth_campaign_events").select("id,event_type,created_at,booking_id,user_id,partner_code,referral_code")
      .ilike("partner_code", code).in("event_type", ["booking","signup"]).limit(1000) : Promise.resolve({ data: [], error: null }),
  ]);

  const registry = (registryResult.data || []) as Row[];
  const codeIds = registry.map(row => String(row.id || "")).filter(Boolean);
  const clickResult = codeIds.length
    ? await supabaseAdmin.from("referral_clicks").select("id,utm_medium,utm_source,created_at")
      .in("referral_code_id", codeIds).order("created_at", { ascending: false }).limit(4000)
    : { data: [], error: null };
  const clicks = (clickResult.data || []) as Row[];
  const events = (eventResult.data || []) as Row[];
  const linkVisits = clicks.length
    ? clicks.filter(row => matchDate(row.created_at,since) && row.utm_medium !== "qr").length
    : events.filter(row => matchDate(row.created_at,since) && row.event_type === "click" && row.event_medium !== "qr").length;
  const qrScans = clicks.length
    ? clicks.filter(row => matchDate(row.created_at,since) && row.utm_medium === "qr").length
    : events.filter(row => matchDate(row.created_at,since) && row.event_medium === "qr").length;

  const signupKeys = new Set<string>();
  function captureSignup(id: unknown, date: unknown) {
    if (!matchDate(date,since) || !id) return;
    signupKeys.add(String(id));
  }
  const relationships = (relationshipResult.data || []) as Row[];
  relationships.forEach(row => captureSignup(row.referred_user_id || row.id,row.signup_at));
  ((signupEventResult.data || []) as Row[]).forEach(row => captureSignup(row.referred_user_id || row.id,row.occurred_at));
  ((bookingResult.data || []) as Row[]).filter(r=>r.event_type==="signup").forEach(row=>captureSignup(row.user_id || row.id,row.created_at));

  const bookings = new Set<string>();
  relationships.filter(row => matchDate(row.first_booking_at,since)).forEach(row=>bookings.add(String(row.referred_user_id || row.id)));
  ((bookingResult.data || []) as Row[]).filter(row=>row.event_type==="booking" && matchDate(row.created_at,since))
    .forEach(row=>bookings.add(String(row.booking_id || row.id)));

  const rewards = (rewardResult.data || []) as Row[];
  const pendingRewards = rewards.filter(row => ["pending","under_review","approved"].includes(String(row.status || "").toLowerCase()));
  const pendingAmount = pendingRewards.reduce((sum,row)=>sum+Number(row.reward_amount || 0),0);
  const campaigns = (campaignResult.data || []) as Row[];
  const warnings = [registryResult.error, eventResult.error, campaignResult.error, rewardResult.error,
    relationshipResult.error, signupEventResult.error, bookingResult.error, clickResult.error]
    .filter(Boolean).map(error => (error as { message: string }).message);
  return { epoch, period, code, registry, clicks, events, linkVisits, qrScans,
    signupCount: signupKeys.size, bookingCount: bookings.size, pendingAmount,
    pendingCount: pendingRewards.length, activeCampaignCount: campaigns.filter(c=>c.status==="active").length,
    warnings: code && !codeVerified ? [...warnings, "Referral code could not be verified"] : warnings, codeVerified };
}
export async function ownedPartner(userId: string): Promise<Partner | null> {
  const { data, error } = await supabaseAdmin.from("partners")
    .select("id,owner_user_id,business_name,referral_code,slug,status,website,city,state")
    .eq("owner_user_id", userId).eq("status", "active")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Partner workspace unavailable");
  return (data || null) as Partner | null;
}
