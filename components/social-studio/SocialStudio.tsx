"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { BarChart3, CalendarDays, Film, Heart, Users, Video as VideoIcon, RefreshCw, ShieldCheck, Trash2, Upload } from "lucide-react";
import { MAX_VIDEO_BYTES, commercialDisclosureReady, reconcileBrandedForPrivacy, type StudioData } from "@/lib/social-studio/model";

const input = "w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-950 focus:ring-2 focus:ring-indigo-400";
const button = "rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold !text-white disabled:opacity-50";
const card = "rounded-2xl bg-white border border-slate-200 p-5 shadow-sm text-slate-900";
const labels: Record<string, string> = { PUBLIC_TO_EVERYONE: "Everyone", MUTUAL_FOLLOW_FRIENDS: "Friends", FOLLOWER_OF_CREATOR: "Followers", SELF_ONLY: "Only me" };
const number = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v.toLocaleString() : "—";
const MUSIC_URL = "https://www.tiktok.com/legal/page/global/music-usage-confirmation/en";
const BRANDED_URL = "https://www.tiktok.com/legal/page/global/bc-policy/en";

export default function SocialStudio({ initialStatus }: { initialStatus: string }) {
  const [data, setData] = useState<StudioData | null>(null), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [message, setMessage] = useState(initialStatus);
  const [caption, setCaption] = useState(""), [date, setDate] = useState(""), [file, setFile] = useState<File | null>(null), [url, setUrl] = useState(""), [duration, setDuration] = useState(0);
  const [kind, setKind] = useState<"draft" | "direct">("draft"), [privacy, setPrivacy] = useState(""), [consent, setConsent] = useState(false);
  const [comments, setComments] = useState(false), [duet, setDuet] = useState(false), [stitch, setStitch] = useState(false);
  const [disclose, setDisclose] = useState(false), [ownBusiness, setOwnBusiness] = useState(false), [branded, setBranded] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/social-studio", { cache: "no-store" });
      if (!r.ok) throw Error();
      setData(await r.json());
    } catch {
      setMessage("Could not load Social Studio. Sign in again or refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/social-studio", { cache: "no-store", signal: controller.signal })
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then((value: StudioData) => { if (!controller.signal.aborted) { setData(value); setLoading(false); } })
      .catch(() => { if (!controller.signal.aborted) { setMessage("Could not load Social Studio. Sign in again or refresh."); setLoading(false); } });
    return () => controller.abort();
  }, []);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const action = async (payload: Record<string, unknown> | FormData, clear = false) => {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const multipart = payload instanceof FormData;
      const r = await fetch("/api/social-studio", { method: "POST", headers: multipart ? {} : { "Content-Type": "application/json" }, body: multipart ? payload : JSON.stringify(payload) });
      const result = await r.json();
      if (!r.ok) throw Error(result.error || "Action failed.");
      setMessage(result.message);
      if (clear) { setCaption(""); setDate(""); }
      if (multipart) {
        setFile(null); setUrl(""); setConsent(false); setDuration(0); setDisclose(false); setOwnBusiness(false); setBranded(false); setPrivacy("");
        if (fileInput.current) fileInput.current.value = "";
      }
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Action failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const profile = data?.profile, creator = data?.creator;
  const uploadAllowed = data?.scopes.includes("video.upload");
  const directAllowed = !!creator && data?.scopes.includes("video.publish");
  const effectiveKind = !uploadAllowed && directAllowed ? "direct" : kind;
  const disclosureReady = commercialDisclosureReady(disclose, ownBusiness, branded);
  const brandedPrivateConflict = branded && privacy === "SELF_ONLY";
  const canSend = !!file && consent && (
    (effectiveKind === "draft" && uploadAllowed) ||
    (effectiveKind === "direct" && directAllowed && privacy && duration > 0 && duration <= creator!.max_video_post_duration_sec && disclosureReady && !brandedPrivateConflict)
  );
  const linked = !!data?.linked || !!data?.connected;
  const disclosureHint = disclose && !ownBusiness && !branded ? "You need to indicate if your content promotes yourself, a third party, or both." : "";
  const labelPrompt = disclose && branded ? "Your photo/video will be labeled as 'Paid partnership'" : disclose && ownBusiness ? "Your photo/video will be labeled as 'Promotional content'" : "";

  return <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-8 sm:py-10">
    <header className="rounded-3xl bg-gradient-to-br from-violet-900 via-indigo-800 to-teal-800 p-6 text-white sm:p-9">
      <div className="flex items-center gap-3"><Film size={28} /><h1 className="text-3xl font-black !text-white sm:text-4xl">SitGuru Social Studio</h1></div>
      <p className="mt-3 max-w-2xl !text-white">Plan original pet content, grow your audience, and connect your own social account. Free for Pet Gurus, creators, partners, ambassadors, and pet parents.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded-full bg-white/20 px-3 py-1.5 font-bold !text-white"><ShieldCheck className="mr-1 inline" size={16} />Private workspace</span>
        <Link href="/account/settings" className="font-semibold !text-white underline">Account settings</Link>
        <Link href="/help" className="font-semibold !text-white underline">Help</Link>
        <Link href="/privacy" className="font-semibold !text-white underline">Privacy policy</Link>
        <Link href="/terms" className="font-semibold !text-white underline">Terms of use</Link>
      </div>
    </header>
    {message && <p role="status" className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 font-medium text-indigo-950">{message}</p>}
    {data?.warning && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">{data.warning}</p>}
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-black">TikTok account</h2>
          <p className="mt-1 text-sm text-slate-600">{loading ? "Checking connection…" : data?.connected ? (profile?.display_name || "Connected account") : linked ? "TikTok authorization expired. Reconnect or disconnect this account." : data?.enabled ? "Connect your personal or business TikTok account." : "TikTok connection is pending platform approval."}</p>
          {data?.mode === "sandbox" && <p className="mt-2 text-sm font-bold text-amber-800">Sandbox test mode — only registered test accounts.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="rounded-xl border px-4 py-3 text-sm font-bold text-slate-900" onClick={() => void refresh()} disabled={loading || busy}><RefreshCw size={15} className="mr-1 inline" />Refresh</button>
          {data?.enabled
            ? <form method="post" action="/api/social-studio/tiktok/start"><button className={button} disabled={busy || loading}>{data.connected ? "Reconnect TikTok" : "Connect TikTok"}</button></form>
            : <button className={button} disabled title="TikTok connection is pending platform approval.">Connect TikTok</button>}
          {linked && <button className="rounded-xl border px-4 py-3 text-sm font-bold text-rose-700" disabled={busy} onClick={() => { if (window.confirm("Disconnect your TikTok account and remove the stored connection?")) void action({ action: "disconnect" }); }}>Disconnect</button>}
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-600">Your credentials and insights are separated from SitGuru’s company account. Revoke access anytime using TikTok account settings.</p>
    </section>
    <section aria-label="TikTok analytics" className="grid grid-cols-2 gap-3 md:grid-cols-4">{[{ label: "Followers", value: profile?.follower_count, Icon: Users, style: "bg-violet-100 text-violet-950" }, { label: "Total likes", value: profile?.likes_count, Icon: Heart, style: "bg-rose-100 text-rose-950" }, { label: "Following", value: profile?.following_count, Icon: BarChart3, style: "bg-sky-100 text-sky-950" }, { label: "Videos", value: profile?.video_count, Icon: VideoIcon, style: "bg-emerald-100 text-emerald-950" }].map(({ label, value, Icon, style }) => <article key={label} className={`rounded-2xl p-4 ${style}`}><Icon size={22} /><p className="mt-2 text-sm font-semibold">{label}</p><p className="mt-1 text-2xl font-black tabular-nums">{number(value)}</p></article>)}</section>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={card}><h2 className="flex items-center gap-2 text-xl font-black"><CalendarDays className="text-indigo-700" size={24} />Content planner</h2>
        <form className="mt-4 space-y-3" onSubmit={e => { e.preventDefault(); void action({ action: "save", caption, planned_for: date || null }, true); }}>
          <label className="block text-sm font-bold">Caption or content idea<textarea className={input + " mt-1 min-h-28"} value={caption} onChange={e => { setCaption(e.target.value); setConsent(false); }} maxLength={2200} required placeholder="A day in the life of my pets…" /></label>
          <label className="block text-sm font-bold">Planned date (optional)<input className={input + " mt-1"} type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
          <button className={button} disabled={busy || !caption.trim()}>Save idea</button><p className="text-xs text-slate-600">Ideas stay private. Dates are reminders, not automatic posting schedules.</p>
        </form>
        <div className="mt-6 space-y-2"><h3 className="font-bold">Saved ideas</h3>{!data?.drafts.length ? <p className="text-sm text-slate-600">No saved ideas yet.</p> : data.drafts.map(d => <article key={d.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex gap-2"><div className="min-w-0 flex-1"><p className="whitespace-pre-wrap break-words text-sm">{d.caption}</p><p className="mt-1 text-xs text-slate-600">{d.planned_for || "Unscheduled"}</p></div><button type="button" className="rounded-lg p-2 text-rose-700" aria-label="Delete idea" disabled={busy} onClick={() => { if (window.confirm("Remove this saved idea?")) void action({ action: "delete", id: d.id }); }}><Trash2 size={19} /></button></div></article>)}</div>
      </section>
      <section className={card}>
        <h2 className="flex items-center gap-2 text-xl font-black"><Upload className="text-teal-700" size={24} />Share original videos</h2>
        {!uploadAllowed && !directAllowed ? <p className="mt-3 rounded-xl bg-slate-100 p-4 text-sm text-slate-700">Video transfer becomes available after you connect TikTok and grant the required permissions. No content is posted automatically.</p> : <form className="mt-4 space-y-3" onSubmit={e => {
          e.preventDefault();
          if (!canSend || !file) return;
          const form = new FormData();
          form.append("video", file); form.append("kind", effectiveKind); form.append("consent", "yes"); form.append("caption", caption); form.append("privacy", privacy); form.append("duration", String(duration)); form.append("creator", creator?.creator_nickname || "");
          form.append("disclose", disclose ? "yes" : "no");
          for (const [k, v] of Object.entries({ comments, duet, stitch, ownBusiness, branded })) form.append(k, v ? "yes" : "no");
          void action(form);
        }}>
          <label className="block text-sm font-bold">Destination<select className={input} value={effectiveKind} onChange={e => { setKind(e.target.value as "draft" | "direct"); setConsent(false); setPrivacy(""); setDisclose(false); setOwnBusiness(false); setBranded(false); }}>{uploadAllowed && <option value="draft">TikTok inbox — finish in TikTok</option>}{directAllowed && <option value="direct">Direct post</option>}</select></label>
          <label className="block text-sm font-bold">Choose MP4 (up to 3.5 MB)<input ref={fileInput} type="file" className={input + " mt-1"} accept="video/mp4" onChange={e => { const f = e.target.files?.[0]; setConsent(false); setDuration(0); if (f && f.size <= MAX_VIDEO_BYTES && f.type === "video/mp4") { setFile(f); setUrl(URL.createObjectURL(f)); } else { setFile(null); setUrl(""); setMessage("Choose an MP4 up to 3.5 MB."); } }} /></label>
          {url && <video src={url} controls playsInline className="max-h-72 w-full rounded-xl bg-black" onLoadedMetadata={e => setDuration(e.currentTarget.duration)} />}
          {effectiveKind === "direct" && creator && <div className="space-y-3 rounded-xl border p-3">
            <p className="font-bold">Posting to {creator.creator_nickname}</p>
            <label className="block text-sm font-bold">Caption<textarea value={caption} onChange={e => { setCaption(e.target.value); setConsent(false); }} maxLength={2200} className={input} /></label>
            <label className="block text-sm font-bold">Who can view this post?
              <select className={input} value={privacy} onChange={e => { const next = e.target.value; setPrivacy(next); setBranded(current => reconcileBrandedForPrivacy(next, current)); setConsent(false); }} required>
                <option value="">Select privacy</option>
                {creator.privacy_level_options.filter(p => data.mode !== "sandbox" || p === "SELF_ONLY").map(p => <option key={p} value={p} disabled={p === "SELF_ONLY" && branded} title={p === "SELF_ONLY" && branded ? "Branded content visibility cannot be set to private." : undefined}>{labels[p] || p}</option>)}
              </select>
            </label>
            {([{ label: "Allow comments", value: comments, set: setComments, disabled: creator.comment_disabled }, { label: "Allow duet", value: duet, set: setDuet, disabled: creator.duet_disabled }, { label: "Allow stitch", value: stitch, set: setStitch, disabled: creator.stitch_disabled }]).map(o => <label key={o.label} className="flex gap-2 text-sm"><input type="checkbox" checked={o.value && !o.disabled} disabled={o.disabled} onChange={e => { o.set(e.target.checked); setConsent(false); }} />{o.label}</label>)}
            <label className="flex items-start gap-2 text-sm font-bold"><input type="checkbox" checked={disclose} onChange={e => { const on = e.target.checked; setDisclose(on); if (!on) { setOwnBusiness(false); setBranded(false); } setConsent(false); }} />Disclose commercial content</label>
            <p className="text-xs text-slate-600">Indicate whether this content promotes yourself, a brand, product, or service. This stays off unless you turn it on.</p>
            {disclose && <div className="space-y-2 rounded-xl bg-slate-50 p-3" title={disclosureHint || undefined}>
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={ownBusiness} onChange={e => { setOwnBusiness(e.target.checked); setConsent(false); }} />Your brand</label>
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={branded} disabled={privacy === "SELF_ONLY"} title={privacy === "SELF_ONLY" ? "Branded content visibility cannot be set to private." : undefined} onChange={e => { setBranded(e.target.checked); setConsent(false); }} />Branded content</label>
              {privacy === "SELF_ONLY" && <p className="text-xs text-slate-600">Branded content visibility cannot be set to private.</p>}
              {disclosureHint && <p className="text-xs font-semibold text-amber-800">{disclosureHint}</p>}
              {labelPrompt && <p className="text-xs text-slate-700">{labelPrompt}</p>}
            </div>}
            <p className="text-xs text-slate-600">Maximum duration: {creator.max_video_post_duration_sec} seconds.</p>
            {disclose && branded
              ? <p className="text-xs">By posting, you agree to TikTok’s <a className="underline" href={BRANDED_URL} target="_blank" rel="noreferrer">Branded Content Policy</a> and <a className="underline" href={MUSIC_URL} target="_blank" rel="noreferrer">Music Usage Confirmation</a>.</p>
              : <p className="text-xs">By posting, you agree to TikTok’s <a className="underline" href={MUSIC_URL} target="_blank" rel="noreferrer">Music Usage Confirmation</a>.</p>}
            <p className="text-xs text-slate-600">After TikTok accepts the upload, processing can take a few minutes before the post appears on the account.</p>
          </div>}
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I own or have permission to share this original content (including any depicted people, pets and audio), and authorize this transfer to my TikTok account.</label>
          <button disabled={busy || !canSend} className={button} title={effectiveKind === "direct" && disclosureHint ? disclosureHint : undefined}>{busy ? "Sending…" : effectiveKind === "draft" ? "Send to TikTok inbox" : "Post to TikTok"}</button>
        </form>}
      </section>
    </div>
    <section className={card}><h2 className="text-xl font-black">My published TikTok videos</h2><p className="mt-1 text-sm text-slate-600">Latest public videos available from TikTok. Private posts may not appear here.</p>
      {data?.connected && !data.scopes.includes("video.list") ? <p className="mt-4 text-sm text-slate-600">Public video listing needs the video.list permission. Reconnect after that Display API scope is granted.</p> : !data?.videos.length ? <p className="mt-4 text-sm text-slate-600">No published videos available.</p> : <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.videos.map(v => <article className="rounded-xl border bg-slate-50 p-4" key={v.id}><p className="font-bold">{v.title || "Untitled video"}</p><dl className="mt-2 grid grid-cols-2 gap-2 text-sm">{[["Views", v.view_count], ["Likes", v.like_count], ["Comments", v.comment_count], ["Shares", v.share_count]].map(([label, value]) => <div key={label}><dt className="text-slate-600">{label}</dt><dd className="font-bold">{number(value)}</dd></div>)}</dl></article>)}</div>}
    </section>
    <p className="text-sm text-slate-600"><Link href="/privacy" className="underline">Privacy policy</Link> · <Link href="/terms" className="underline">Terms of use</Link></p>
  </main>;
}
