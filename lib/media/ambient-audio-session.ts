type AudioSessionType =
  | "auto"
  | "playback"
  | "transient"
  | "transient-solo"
  | "ambient";

type NavigatorWithAudioSession = Navigator & {
  audioSession?: {
    type?: AudioSessionType;
  };
};

const videoPlayers = new Set<symbol>();

export function hasVideoAudioSession() { return videoPlayers.size > 0; }

export function setVideoAudioSession(owner:symbol, playing:boolean) {
  if (playing) videoPlayers.add(owner);
  else if (!videoPlayers.delete(owner)) return;
  if (typeof navigator === "undefined") return;
  const session = (navigator as NavigatorWithAudioSession).audioSession;
  try { if (session) session.type = videoPlayers.size ? "playback" : "ambient"; } catch {}
}

export function setAmbientAudioSession() {
  if (hasVideoAudioSession()) return;
  if (typeof navigator === "undefined") return;

  const session = (navigator as NavigatorWithAudioSession).audioSession;
  if (!session) return;

  try {
    if (session.type !== "ambient") session.type = "ambient";
  } catch {
    // Safari-only API. Other browsers ignore this.
  }
}

export function canPlayPageSound() {
  if (typeof document === "undefined") return false;
  if (document.visibilityState !== "visible") return false;

  const activation = navigator.userActivation;
  if (activation && !activation.hasBeenActive) return false;

  return true;
}

/**
 * Mobile browsers can seize Bluetooth/CarPlay audio even when Web Audio is
 * marked ambient. Never create an automatic audio context or speech alert
 * on those devices; external radio/media playback cannot be reliably detected.
 */
export function protectsExternalAudio(userAgent: string, touchPoints: number, coarsePointer: boolean) {
  return /iPhone|iPad|iPod|Android|Mobile/i.test(userAgent) ||
    (/Macintosh|Mac OS X/i.test(userAgent) && touchPoints > 1) ||
    coarsePointer;
}

export function isMobileAudioSensitiveDevice() {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  return protectsExternalAudio(navigator.userAgent, navigator.maxTouchPoints || 0, window.matchMedia?.("(pointer: coarse)").matches ?? false);
}

export function isMessengerAudioRoute(pathname: string) {
  return /(?:^|\/)(?:messages|messenger)(?:\/|$)/.test(pathname);
}

export function canPlayAutomaticPageSound() {
  if (typeof window === "undefined" || typeof navigator === "undefined" || !canPlayPageSound()) return false;
  if (isMobileAudioSensitiveDevice()) return false;
  if (hasVideoAudioSession()) return false;
  // Don't compete with a podcast or other media playing inside SitGuru.
  if (navigator.mediaSession?.playbackState === "playing") return false;
  return !Array.from(document.querySelectorAll<HTMLMediaElement>("audio, video")).some(
    media => !media.paused && !media.ended && !media.muted && media.volume > 0,
  );
}

export function prepareSilentBackgroundVideo(video: HTMLVideoElement) {
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("x-webkit-airplay", "deny");
  video.disableRemotePlayback = true;
  video.disablePictureInPicture = true;
}
