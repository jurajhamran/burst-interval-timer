import { useSettingsStore } from "@/features/settings/store";

let audioCtx: AudioContext | null = null;

/** Brief hold at full level before the fade, for a slightly louder cue. */
const HOLD_SECONDS = 0.008;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

export function beep(freq = 880, ms = 120) {
  try {
    const { soundEnabled, volume } = useSettingsStore.getState();
    if (!soundEnabled || volume <= 0) return;

    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const start = ctx.currentTime;
    const duration = ms / 1000;
    const peak = Math.min(1, volume);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(peak, start);
    gain.gain.setValueAtTime(
      peak,
      start + Math.min(HOLD_SECONDS, duration * 0.5),
    );
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration);
  } catch {
    // ignore audio errors
  }
}
