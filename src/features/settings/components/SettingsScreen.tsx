import { useState, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ThemeSwitcher } from "@/features/theme/components/ThemeSwitcher";
import { PageContainer } from "@/components/layout/PageContainer";
import { InstallButton } from "@/pwa/InstallButton";
import { PageHeader } from "@/components/layout/PageHeader";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/Button";
import { useSettingsStore } from "../store";
import { unlockAudio } from "@/lib/audio";
import { cuePhaseStart } from "@/features/timer/cues";
import { canVibrate, vibrate } from "@/lib/vibrate";
import { Download, Upload, AlertTriangle, ChevronRight } from "lucide-react";
import { exportBackup, readBackupFile } from "@/features/backup/io";
import {
  formatLastBackup,
  shouldShowBackupReminder,
} from "@/features/backup/lastBackup";
import { toast } from "@/features/toast/store";
import { planImport } from "@/features/backup/backup";
import { useWorkoutsStore } from "@/features/workouts/store";
import { useHistoryStore } from "@/features/history/store";
import { useAuthStore } from "@/features/auth/store";
import { useProfileStore } from "@/features/profile/store";
import { useLifetimeStore } from "@/features/lifetime/store";
import { useTombstoneStore } from "@/features/sync/tombstoneStore";
import type { Units } from "@/features/profile/types/types";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function describeImport(
  plan: ReturnType<typeof planImport> & { skipped: number },
): string {
  const parts: string[] = [];
  if (plan.workoutsToAdd.length > 0) {
    parts.push(countLabel(plan.workoutsToAdd.length, "workout", "workouts"));
  }
  if (plan.entriesToAdd.length > 0) {
    parts.push(
      countLabel(plan.entriesToAdd.length, "history entry", "history entries"),
    );
  }
  if (plan.measurementsToApply.length > 0) {
    parts.push(
      countLabel(
        plan.measurementsToApply.length,
        "body measurement",
        "body measurements",
      ),
    );
  }
  if (plan.lifetimeToApply.length > 0) {
    parts.push("lifetime totals");
  }
  if (plan.profileToApply) parts.push("body details");
  if (plan.settingsToApply) parts.push("training preferences");

  const summary = `${parts.join(", ")} will be added.`;
  const duplicates =
    plan.duplicates > 0
      ? ` ${plan.duplicates} already exist and will be skipped.`
      : "";
  const skipped =
    plan.skipped > 0 ? ` ${plan.skipped} invalid items were ignored.` : "";
  return `${summary}${duplicates}${skipped}`;
}

export function SettingsScreen() {
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const countdownSoundEnabled = useSettingsStore(
    (s) => s.countdownSoundEnabled,
  );
  const volume = useSettingsStore((s) => s.volume);
  const vibrationEnabled = useSettingsStore((s) => s.vibrationEnabled);
  const confettiEnabled = useSettingsStore((s) => s.confettiEnabled);
  const lastBackupAt = useSettingsStore((s) => s.lastBackupAt);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);
  const setCountdownSoundEnabled = useSettingsStore(
    (s) => s.setCountdownSoundEnabled,
  );
  const setVolume = useSettingsStore((s) => s.setVolume);
  const setVibrationEnabled = useSettingsStore((s) => s.setVibrationEnabled);
  const setConfettiEnabled = useSettingsStore((s) => s.setConfettiEnabled);
  const setLastBackupAt = useSettingsStore((s) => s.setLastBackupAt);

  const units = useProfileStore((s) => s.profile.units);
  const updateProfile = useProfileStore((s) => s.updateProfile);
  const applyProfile = useProfileStore((s) => s.applyProfile);
  const applyMeasurement = useProfileStore((s) => s.applyMeasurement);
  const applyDevices = useLifetimeStore((s) => s.applyDevices);

  const authStatus = useAuthStore((s) => s.status);
  const signedIn = authStatus === "signedIn";
  const authResolved = authStatus !== "initializing";
  const showBackupReminder =
    authResolved &&
    shouldShowBackupReminder({ signedIn, lastBackupAt });

  const addWorkouts = useWorkoutsStore((s) => s.addWorkouts);
  const addEntries = useHistoryStore((s) => s.addEntries);

  const [pendingImport, setPendingImport] = useState<
    (ReturnType<typeof planImport> & { skipped: number }) | null
  >(null);
  const [importConfirmOpen, setImportConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    let result: Awaited<ReturnType<typeof readBackupFile>>;
    try {
      result = await readBackupFile(file);
    } catch {
      toast.error("Couldn't read the backup file");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (!result.ok) {
      toast.error("Invalid backup file");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const profileState = useProfileStore.getState();
    const existing = {
      workouts: useWorkoutsStore.getState().workouts,
      history: useHistoryStore.getState().entries,
      profile: profileState.profile,
      measurements: profileState.measurements,
      lifetime: useLifetimeStore.getState().devices,
    };
    const plan = planImport(existing, {
      workouts: result.workouts,
      history: result.history,
      profile: result.profile,
      measurements: result.measurements,
      lifetime: result.lifetime,
      settings: result.settings,
    });
    const hasChanges =
      plan.workoutsToAdd.length > 0 ||
      plan.entriesToAdd.length > 0 ||
      plan.measurementsToApply.length > 0 ||
      plan.lifetimeToApply.length > 0 ||
      plan.profileToApply !== null ||
      plan.settingsToApply !== null;
    if (!hasChanges) {
      toast.info("Nothing new to import");
    } else {
      setPendingImport({ ...plan, skipped: result.skipped });
      setImportConfirmOpen(true);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    addWorkouts(pendingImport.workoutsToAdd);
    addEntries(pendingImport.entriesToAdd);
    for (const entry of pendingImport.measurementsToApply) {
      applyMeasurement(entry);
    }
    if (pendingImport.lifetimeToApply.length > 0) {
      applyDevices(pendingImport.lifetimeToApply);
    }
    if (pendingImport.profileToApply) {
      applyProfile(pendingImport.profileToApply);
    }
    if (pendingImport.settingsToApply) {
      const settings = pendingImport.settingsToApply;
      setSoundEnabled(settings.soundEnabled);
      setCountdownSoundEnabled(settings.countdownSoundEnabled);
      setVolume(settings.volume);
      setVibrationEnabled(settings.vibrationEnabled);
      setConfettiEnabled(settings.confettiEnabled);
    }
    useTombstoneStore.getState().removeTombstonesFor([
      ...pendingImport.workoutsToAdd.map((workout) => ({
        kind: "workout" as const,
        id: workout.id,
      })),
      ...pendingImport.entriesToAdd.map((entry) => ({
        kind: "history" as const,
        id: entry.id,
      })),
      ...pendingImport.measurementsToApply.map((entry) => ({
        kind: "measurement" as const,
        id: entry.date,
      })),
    ]);
    const count = pendingImport.workoutsToAdd.length;
    toast.success(
      count > 0
        ? `Imported ${count} ${count === 1 ? "workout" : "workouts"}`
        : "Import complete",
    );
    setPendingImport(null);
    setImportConfirmOpen(false);
  };

  return (
    <PageContainer>
      <PageHeader title="Settings" />

      <div className="pb-2">
        <InstallButton />
      </div>

      <div className="space-y-6 pb-6">
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Appearance
          </h2>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface-2">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <ThemeSwitcher showLabels />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">Confetti</p>
                <p className="text-xs text-muted-foreground">
                  Celebrate when you finish a workout
                </p>
              </div>
              <Switch
                checked={confettiEnabled}
                onCheckedChange={(checked: boolean) => setConfettiEnabled(checked)}
                aria-label="Confetti"
                className="h-7 w-12 data-checked:bg-brand data-unchecked:bg-surface-3"
              />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Measurements
          </h2>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface-2">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">Units</p>
                <p className="text-xs text-muted-foreground">
                  Weight and height display
                </p>
              </div>
              <ToggleGroup
                value={[units]}
                onValueChange={(values) => {
                  const next = values[0];
                  if (next) updateProfile({ units: next as Units });
                }}
                variant="outline"
                spacing={0}
                aria-label="Units"
                className="shrink-0"
              >
                <ToggleGroupItem
                  value="metric"
                  aria-label="Metric (kg / cm)"
                  className="h-9 px-2.5 text-xs"
                >
                  Metric
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="imperial"
                  aria-label="Imperial (lb / ft)"
                  className="h-9 px-2.5 text-xs"
                >
                  Imperial
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Sound
          </h2>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface-2">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="font-medium text-sm">Sound</span>
              <Switch
                checked={soundEnabled}
                onCheckedChange={(checked: boolean) => setSoundEnabled(checked)}
                aria-label="Sound"
                className="h-7 w-12 data-checked:bg-brand data-unchecked:bg-surface-3"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">Countdown beeps</p>
                <p className="text-xs text-muted-foreground">
                  Beep at 3, 2, 1 seconds
                </p>
              </div>
              <Switch
                checked={countdownSoundEnabled}
                onCheckedChange={(checked: boolean) =>
                  setCountdownSoundEnabled(checked)
                }
                aria-label="Countdown beeps"
                className="h-7 w-12 data-checked:bg-brand data-unchecked:bg-surface-3"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="font-medium text-sm">Volume</span>
              <div className="flex items-center gap-3">
                <div className="w-64">
                  <Slider
                    value={[volume]}
                    onValueChange={(value) =>
                      setVolume(Array.isArray(value) ? value[0] : value)
                    }
                    min={0}
                    max={1}
                    step={0.1}
                    disabled={!soundEnabled}
                    aria-label="Volume"
                    className="w-full"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="font-medium text-sm">Test sound</span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  unlockAudio();
                  cuePhaseStart();
                }}
              >
                Test
              </Button>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Vibration
          </h2>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface-2">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">Vibration</p>
                {!canVibrate && (
                  <p className="text-xs text-muted-foreground">
                    Not supported on this device
                  </p>
                )}
              </div>
              <Switch
                checked={vibrationEnabled}
                onCheckedChange={(checked: boolean) => setVibrationEnabled(checked)}
                aria-label="Vibration"
                disabled={!canVibrate}
                className="h-7 w-12 data-checked:bg-brand data-unchecked:bg-surface-3"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="font-medium text-sm">Test vibration</span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => vibrate([200, 100, 200, 100, 400])}
                disabled={!canVibrate}
              >
                Test
              </Button>
            </div>
          </div>
        </section>
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Data
          </h2>
          {showBackupReminder && (
            <div className="mt-2 flex items-start gap-2 rounded-xl bg-work/10 p-3 text-sm text-work">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                Your data lives only on this device. Export a backup to keep
                them safe.
              </p>
            </div>
          )}
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface-2">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">Export backup</p>
                <p
                  className={`text-xs ${
                    showBackupReminder
                      ? "text-work"
                      : "text-muted-foreground"
                  }`}
                >
                  {signedIn
                    ? "Save a copy of your synced data"
                    : lastBackupAt === null
                      ? "Never backed up"
                      : `Last backup: ${formatLastBackup(lastBackupAt)}`}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  void (async () => {
                    try {
                      const exported = await exportBackup();
                      if (exported) {
                        setLastBackupAt(Date.now());
                        toast.success("Backup exported");
                      }
                    } catch {
                      toast.error("Couldn't export backup");
                    }
                  })();
                }}
              >
                <Download className="size-4" />
                Export
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">Import backup</p>
                <p className="text-xs text-muted-foreground">
                  Merges with your current data
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-4" />
                Import
              </Button>
              <input
                ref={fileInputRef}
                id="backup-file"
                name="backup-file"
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  void handleImportFile(e);
                }}
              />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            About
          </h2>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface-2">
            <Link
              to="/privacy"
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm">Privacy policy</p>
                <p className="text-xs text-muted-foreground">
                  What Burst stores and where
                </p>
              </div>
              <ChevronRight
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
            </Link>
            <Link
              to="/terms"
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm">Terms of Service</p>
                <p className="text-xs text-muted-foreground">
                  The rules for using Burst
                </p>
              </div>
              <ChevronRight
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
            </Link>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={importConfirmOpen}
        title="Import backup?"
        description={
          pendingImport ? describeImport(pendingImport) : ""
        }
        confirmLabel="Import"
        onConfirm={confirmImport}
        onCancel={() => {
          setImportConfirmOpen(false);
          setPendingImport(null);
        }}
      />
    </PageContainer>
  );
}
