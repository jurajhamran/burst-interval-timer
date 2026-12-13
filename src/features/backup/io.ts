import { useWorkoutsStore } from "@/features/workouts/store";
import { useHistoryStore } from "@/features/history/store";
import { useProfileStore } from "@/features/profile/store";
import { useLifetimeStore } from "@/features/lifetime/store";
import { useSettingsStore } from "@/features/settings/store";
import { buildBackup, parseBackup, backupFileName } from "./backup";

export async function exportBackup(): Promise<boolean> {
  const workouts = useWorkoutsStore.getState().workouts;
  const history = useHistoryStore.getState().entries;
  const { profile, measurements } = useProfileStore.getState();
  const lifetime = useLifetimeStore.getState().devices;
  const {
    soundEnabled,
    countdownSoundEnabled,
    volume,
    vibrationEnabled,
    confettiEnabled,
  } = useSettingsStore.getState();

  const data = buildBackup({
    workouts,
    history,
    profile,
    measurements,
    lifetime,
    settings: {
      soundEnabled,
      countdownSoundEnabled,
      volume,
      vibrationEnabled,
      confettiEnabled,
    },
  });
  const file = new File([JSON.stringify(data, null, 2)], backupFileName(), {
    type: "application/json",
  });

  if (
    window.matchMedia("(pointer: coarse)").matches &&
    navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return false;
      }
      throw err;
    }
  } else {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return true;
}

export async function readBackupFile(
  file: File,
): Promise<ReturnType<typeof parseBackup>> {
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: "File is too large (max 5 MB)" };
  }
  const text = await file.text();
  return parseBackup(text);
}
