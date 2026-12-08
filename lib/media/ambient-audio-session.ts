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
    session.type = "ambient";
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
