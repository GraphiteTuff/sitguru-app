"use client";

import { useEffect, useState } from "react";
import { Bell, Check, Play } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { MESSENGER_SOUNDS, SOUND_METADATA_KEY, SOUND_EVENT, cacheMessengerSound, normalizeMessengerSound, playMessengerSound, type MessengerSound } from "@/lib/notifications/messenger-sounds";

export default function MessengerSoundSettings() {
  const [sound, setSound] = useState<MessengerSound>("classic");
  const [saved, setSaved] = useState<MessengerSound>("classic");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  useEffect(() => {
    let alive = true;
    void Promise.resolve().then(() => {
      if (alive && typeof Notification !== "undefined") setBrowserPermission(Notification.permission);
    });
    return () => { alive = false; };
  }, []);
  async function enableBrowserAlerts() {
    if (typeof Notification === "undefined") return;
    try { setBrowserPermission(await Notification.requestPermission()); }
    catch { setNotice("Browser alerts are not available on this device."); }
  }
  useEffect(() => {
    let alive = true;
    void supabase.auth.getUser().then(({data}) => {
      if (!alive) return;
      const user = data.user;
      if (user) {
        const preference = cacheMessengerSound(user.id, user.user_metadata?.[SOUND_METADATA_KEY]);
        setUserId(user.id); setSound(preference); setSaved(preference);
      }
      setLoading(false);
    }).catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  async function save() {
    if (!userId || saving) return;
    setSaving(true); setNotice("");
    try {
      const { data, error } = await supabase.auth.updateUser({ data: { [SOUND_METADATA_KEY]: sound } });
      if (error || data.user?.id !== userId) throw new Error("Unable to save preference");
      const preference = normalizeMessengerSound(data.user.user_metadata?.[SOUND_METADATA_KEY]);
      cacheMessengerSound(userId, preference);
      setSaved(preference); setSound(preference);
      window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: { userId, sound: preference } }));
      setNotice("Your Messenger sound is saved to your account.");
    } catch { setNotice("Couldn't save your sound. Please try again."); }
    finally { setSaving(false); }
  }
  return (
    <section id="messenger-sounds" className="scroll-mt-24 rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-800"><Bell size={24}/></div>
        <div><h2 className="text-xl font-black text-slate-950">Messenger sounds</h2><p className="mt-1 text-sm text-slate-600">Choose your incoming message chime.</p></div>
      </div>
      {loading ? <p className="mt-4 text-sm text-slate-500">Loading preferences…</p> : !userId ? <p className="mt-4 text-sm text-slate-600">Sign in to personalize your Messenger sounds.</p> : <>
        <div role="radiogroup" aria-label="Incoming message sound" className="mt-5 grid gap-2 sm:grid-cols-2">
          {MESSENGER_SOUNDS.map(option => (
            <div key={option.id} className={`flex min-w-0 items-center gap-2 rounded-2xl border p-3 ${sound === option.id ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600" : "border-slate-200"}`}>
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input className="h-4 w-4 shrink-0 accent-emerald-700" type="radio" name="messenger-sound" value={option.id} checked={sound === option.id} onChange={() => { setSound(option.id); setNotice(""); }}/>
                <span className="text-2xl" aria-hidden="true">{option.emoji}</span>
                <span className="min-w-0"><span className="block font-bold text-slate-900">{option.label}</span><span className="block text-xs text-slate-500">{option.description}</span></span>
              </label>
              {option.id !== "silent" && <button type="button" aria-label={`Preview ${option.label}`} title={`Preview ${option.label}`} onClick={() => void playMessengerSound(option.id, true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-emerald-800 ring-1 ring-emerald-100 hover:bg-emerald-100"><Play size={17}/></button>}
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">Your choice follows your SitGuru account across browsers. Automatic web chimes are suppressed on phones and tablets to avoid interrupting radio, Bluetooth or other audio. Desktop chimes play when no active site media is detected. Preview buttons remain available; phone push alerts use your device settings. Visual alerts and email are unaffected.</p>
        {browserPermission === "default" && <button type="button" onClick={() => void enableBrowserAlerts()} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2 text-sm font-bold text-emerald-800"><Bell size={17}/> Enable browser alerts</button>}
        {browserPermission === "denied" && <p className="mt-3 text-xs text-slate-500">Browser alerts are blocked. You can allow them in your browser’s site settings.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void save()} disabled={saving || sound === saved} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0d5c3a] px-4 py-2 text-sm font-bold !text-white disabled:opacity-50"><Check size={17}/>{saving ? "Saving…" : "Save sound"}</button>
          {notice && <span role="status" className="text-sm text-slate-700">{notice}</span>}
        </div>
      </>}
    </section>
  );
}
