import Image from "next/image";
import QRCode from "qrcode";
import { createPublisherCampaign } from "@/app/affiliate/dashboard/actions";
import { publisherReferralUrl } from "@/lib/affiliates/links";
import { getAffiliatePublisherControls } from "@/lib/affiliates/program";
import { publisherTrackingConfigured } from "@/lib/affiliates/publisher-visit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { PublisherLinkSharing } from "./PublisherLinkSharing";

type LinkRow = { id: string; affiliate_id: string; campaign: string; code: string; visits: number; qr_visits: number };
type Account = { id: string; display_name: string };

export async function PublisherReferralLinks({ actor, accounts, result }: { actor: string; accounts: Account[]; result?: string }) {
  const [controls, { data, error }, memberships] = await Promise.all([
    getAffiliatePublisherControls(),
    supabaseAdmin.rpc("list_affiliate_publisher_links", { actor }),
    supabaseAdmin.from("affiliate_publisher_intake").select("affiliate_id")
      .in("affiliate_id", accounts.map((account) => account.id)).eq("status", "active"),
  ]);
  const publisherAccountIds = new Set(memberships.data?.map((row) => row.affiliate_id));
  const publisherAccounts = accounts.filter((account) => publisherAccountIds.has(account.id));
  if (!memberships.error && !publisherAccounts.length) return null;
  const trackingEnabled = controls.referral_tracking && publisherTrackingConfigured();
  const rows: LinkRow[] = Array.isArray(data) ? data : [];
  const links = await Promise.all(rows.map(async (row) => {
    const qrUrl = publisherReferralUrl(row.code, "qr");
    return { ...row, image: trackingEnabled && qrUrl ? await QRCode.toDataURL(qrUrl, { width: 384, margin: 4 }) : null };
  }));

  return (
    <section id="referral-links" className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-4 sm:p-6">
      <h2 className="text-xl font-black">My referral links</h2>
      {!trackingEnabled && <p>Public referral tracking is off. You can prepare campaign names here.</p>}
      {result === "ready" && <p role="status">Campaign link saved.</p>}
      {result === "invalid" && <p role="alert">Enter a campaign name with letters, numbers, and hyphens.</p>}
      {result === "unavailable" && <p role="alert">The link could not be saved. Check that this publisher account is active and has fewer than 20 campaigns.</p>}
      {(error || memberships.error) && <p role="alert">Campaign links are temporarily unavailable.</p>}
      {!error && !memberships.error && publisherAccounts.map((account) => (
        <div key={account.id} className="min-w-0 space-y-4 rounded-xl border border-emerald-100 p-4">
          <h3 className="break-words font-bold">{account.display_name}</h3>
          <form action={createPublisherCampaign} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="account" value={account.id} />
            <label className="min-w-0 grow text-sm font-semibold">
              Campaign name
              <input name="campaign" placeholder="spring-newsletter" maxLength={40} pattern="[a-z0-9]([a-z0-9\\-]{0,38}[a-z0-9])?" required
                className="mt-1 block min-h-11 w-full rounded-lg border border-emerald-200 px-3 font-normal" />
            </label>
            <button className="min-h-11 rounded-lg bg-emerald-800 px-3 font-semibold !text-white">Save campaign</button>
          </form>
          <ul className="space-y-3">
            {links.filter((link) => link.affiliate_id === account.id).map((link) => {
              const url = publisherReferralUrl(link.code);
              const emailUrl = publisherReferralUrl(link.code, "email");
              if (!url || !emailUrl) return null;
              return (
                <li key={link.id} className="min-w-0 space-y-2 rounded-lg bg-emerald-50 p-3">
                  <h4 className="break-words font-bold">{link.campaign}</h4>
                  <p className="text-sm">{link.visits} tracked visits and {link.qr_visits} QR visits in the last 30 days</p>
                  {trackingEnabled && (
                    <>
                      <p className="break-all text-sm">{url}</p>
                      <PublisherLinkSharing url={url} emailUrl={emailUrl} />
                      {link.image && (
                        <details>
                          <summary className="min-h-11 cursor-pointer pt-2 font-semibold text-emerald-900">View QR code</summary>
                          <Image src={link.image} width={384} height={384} unoptimized alt={link.campaign + " SitGuru referral QR code"} className="my-2 h-auto max-w-full rounded-lg" />
                          <a href={link.image} download={link.campaign + "-sitguru-qr.png"} className="inline-flex min-h-11 items-center font-bold text-emerald-900 underline">Download QR code</a>
                        </details>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
