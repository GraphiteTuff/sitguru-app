"use client";

import { useEffect } from "react";
import { isMobileAudioSensitiveDevice, setAmbientAudioSession } from "@/lib/media/ambient-audio-session";

export default function AmbientAudioSession() {
  useEffect(() => {
    // Never acquire or reset mobile audio focus merely by opening a page.
    if (!isMobileAudioSensitiveDevice()) setAmbientAudioSession();
  }, []);

  return null;
}
