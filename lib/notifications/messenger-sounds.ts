import { canPlayAutomaticPageSound, setAmbientAudioSession } from "@/lib/media/ambient-audio-session";

export const MESSENGER_SOUNDS = [
  { id: "classic", label: "SitGuru Chime", emoji: "🔔", description: "A bright two-note alert" },
  { id: "retro", label: "Retro Mail", emoji: "💌", description: "An original nostalgic mail tone" },
  { id: "meow", label: "Cat Meow", emoji: "🐱", description: "A playful synthesized meow" },
  { id: "bark", label: "Dog Bark", emoji: "🐶", description: "A short synthesized double bark" },
  { id: "moo", label: "Cow Moo", emoji: "🐮", description: "A low, friendly synthesized moo" },
  { id: "chirp", label: "Bird Chirp", emoji: "🐦", description: "A light rising chirp" },
  { id: "soft", label: "Soft Bell", emoji: "✨", description: "A gentle single tone" },
  { id: "silent", label: "Silent", emoji: "🔇", description: "Visual alerts without sound" },
] as const;
export type MessengerSound = typeof MESSENGER_SOUNDS[number]["id"];
export const SOUND_METADATA_KEY = "sitguru_messenger_sound";
export const SOUND_EVENT = "sitguru:messenger-sound";
export function normalizeMessengerSound(value: unknown): MessengerSound {
  return MESSENGER_SOUNDS.some(item => item.id === value) ? value as MessengerSound : "classic";
}
const cache = new Map<string, MessengerSound>();
export function cacheMessengerSound(userId: string, value: unknown) {
  const sound = normalizeMessengerSound(value);
  if (!userId) return sound;
  cache.set(userId, sound);
  try { localStorage.setItem(`sitguru-messenger-sound:${userId}`, sound); } catch {}
  return sound;
}
export function getMessengerSound(userId: string) {
  if (typeof window !== "undefined" && userId) {
    try {
      const value = localStorage.getItem(`sitguru-messenger-sound:${userId}`);
      if (value) return normalizeMessengerSound(value);
    } catch {}
  }
  return cache.get(userId) || "classic";
}

let lastPlayedAt = 0;
let activeContext: AudioContext | null = null;
/** Original short synthesized tones; no external sound assets or tracking. */
export async function playMessengerSound(sound: MessengerSound, preview = false) {
  if (sound === "silent" || (!preview && !canPlayAutomaticPageSound())) return;
  if (!preview && Date.now() - lastPlayedAt < 900) return;
  try {
    const Context = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    setAmbientAudioSession();
    if (activeContext && activeContext.state !== "closed") await activeContext.close().catch(() => {});
    if (!preview && !canPlayAutomaticPageSound()) return;
    const context = new Context();
    activeContext = context;
    if (context.state === "suspended") await context.resume();
    lastPlayedAt = Date.now();
    const start = context.currentTime + 0.015;
    const tone = (freq: number, end: number, delay: number, duration: number, volume = 0.075, wave: OscillatorType = "sine", filterHz = 3500) => {
      const osc = context.createOscillator(), gain = context.createGain(), filter = context.createBiquadFilter();
      const at = start + delay;
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, at);
      osc.frequency.exponentialRampToValueAtTime(end, at + duration * 0.95);
      filter.type = "lowpass";
      filter.frequency.value = filterHz;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(filter).connect(gain).connect(context.destination);
      osc.start(at); osc.stop(at + duration + 0.01);
    };
    switch (sound) {
      case "retro": tone(523,523,0,.15,.08,"triangle"); tone(784,784,.15,.17,.07,"triangle"); tone(1047,1047,.31,.32,.07,"triangle"); break;
      case "meow": tone(520,790,0,.18,.06,"triangle",1800); tone(790,390,.13,.52,.085,"sawtooth",1700); tone(1040,780,.13,.4,.013,"sine"); break;
      case "bark": tone(270,110,0,.20,.09,"sawtooth",900); tone(310,140,.25,.22,.09,"sawtooth",1100); break;
      case "moo": tone(120,88,0,.78,.10,"sawtooth",600); tone(180,132,0,.67,.025,"triangle",800); break;
      case "chirp": tone(1250,2500,0,.16,.045); tone(1700,2900,.20,.18,.045); break;
      case "soft": tone(660,660,0,.55,.055); break;
      default: tone(880,880,0,.22,.065,"triangle"); tone(1175,1175,.16,.28,.075,"triangle"); break;
    }
    window.setTimeout(() => { if (context.state !== "closed") void context.close().catch(() => {}); if (activeContext === context) activeContext = null; }, 1100);
  } catch {
    // Browser policies can prevent audio. Visual and email alerts still work.
  }
}
