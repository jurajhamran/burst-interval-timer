import type { Workout } from "@/features/workouts/types/types";
import type { HistoryEntry } from "@/features/history/types/types";
import type {
  UserProfile,
  WeightEntry,
} from "@/features/profile/types/types";
import type { LifetimeRecord } from "@/features/lifetime/types/types";
import { normalizeWorkout } from "@/features/workouts/store";
import { appendNameSuffix } from "@/features/workouts/copyName";
import { normalizeEntry } from "@/features/history/store";
import { normalizeLifetimeRecord } from "@/features/lifetime/store";
import {
  UserProfileSchema,
  WeightEntrySchema,
} from "@/features/profile/types/types";
import { mergeLifetimeRecords } from "@/features/lifetime/stats";
import {
  BackupSettingsSchema,
  type BackupSettings,
} from "./types/schemas";

export const BACKUP_VERSION = 2;

export interface BackupData {
  app: "tabata-timer";
  version: number;
  exportedAt: string;
  workouts: Workout[];
  history: HistoryEntry[];
  profile?: UserProfile;
  measurements?: WeightEntry[];
  lifetime?: LifetimeRecord[];
  settings?: BackupSettings;
}

export interface BackupSource {
  workouts: Workout[];
  history: HistoryEntry[];
  profile?: UserProfile;
  measurements?: WeightEntry[];
  lifetime?: LifetimeRecord[];
  settings?: BackupSettings;
}

export function buildBackup(
  source: BackupSource,
  now: Date = new Date(),
): BackupData {
  return {
    app: "tabata-timer",
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    workouts: source.workouts,
    history: source.history,
    ...(source.profile ? { profile: source.profile } : {}),
    ...(source.measurements ? { measurements: source.measurements } : {}),
    ...(source.lifetime ? { lifetime: source.lifetime } : {}),
    ...(source.settings ? { settings: source.settings } : {}),
  };
}

export interface ParsedBackup {
  workouts: Workout[];
  history: HistoryEntry[];
  profile: UserProfile | null;
  measurements: WeightEntry[];
  lifetime: LifetimeRecord[];
  settings: BackupSettings | null;
  skipped: number;
}

export function parseBackup(
  text: string,
): ({ ok: true } & ParsedBackup) | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "Invalid JSON" };
  }

  if (typeof parsed !== "object" || parsed === null) {
    return { ok: false, error: "Invalid backup file" };
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.app !== "tabata-timer") {
    return { ok: false, error: "Not a tabata-timer backup" };
  }

  if (typeof obj.version !== "number") {
    return { ok: false, error: "Missing version" };
  }

  if (obj.version > BACKUP_VERSION) {
    return {
      ok: false,
      error: "This backup was made by a newer version of the app",
    };
  }

  if (!Array.isArray(obj.workouts) || !Array.isArray(obj.history)) {
    return { ok: false, error: "Missing workouts or history arrays" };
  }

  let skipped = 0;
  const workouts: Workout[] = [];
  for (const raw of obj.workouts) {
    const w = normalizeWorkout(raw);
    if (w) workouts.push(w);
    else skipped += 1;
  }

  const history: HistoryEntry[] = [];
  for (const raw of obj.history) {
    const e = normalizeEntry(raw);
    if (e) history.push(e);
    else skipped += 1;
  }

  let profile: UserProfile | null = null;
  if (obj.profile !== undefined) {
    const result = UserProfileSchema.safeParse(obj.profile);
    if (result.success) profile = result.data;
    else skipped += 1;
  }

  const measurements: WeightEntry[] = [];
  if (obj.measurements !== undefined) {
    if (Array.isArray(obj.measurements)) {
      for (const raw of obj.measurements) {
        const result = WeightEntrySchema.safeParse(raw);
        if (result.success) measurements.push(result.data);
        else skipped += 1;
      }
    } else {
      skipped += 1;
    }
  }

  const lifetime: LifetimeRecord[] = [];
  if (obj.lifetime !== undefined) {
    if (Array.isArray(obj.lifetime)) {
      for (const raw of obj.lifetime) {
        const record = normalizeLifetimeRecord(raw);
        if (record) lifetime.push(record);
        else skipped += 1;
      }
    } else {
      skipped += 1;
    }
  }

  let settings: BackupSettings | null = null;
  if (obj.settings !== undefined) {
    const result = BackupSettingsSchema.safeParse(obj.settings);
    if (result.success) settings = result.data;
    else skipped += 1;
  }

  return {
    ok: true,
    workouts,
    history,
    profile,
    measurements,
    lifetime,
    settings,
    skipped,
  };
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export interface ImportSource {
  workouts: Workout[];
  history: HistoryEntry[];
  measurements?: WeightEntry[];
  profile?: UserProfile;
  lifetime?: LifetimeRecord[];
}

export interface ImportIncoming {
  workouts: Workout[];
  history: HistoryEntry[];
  measurements?: WeightEntry[];
  profile?: UserProfile | null;
  lifetime?: LifetimeRecord[];
  settings?: BackupSettings | null;
}

export interface ImportPlan {
  workoutsToAdd: Workout[];
  entriesToAdd: HistoryEntry[];
  measurementsToApply: WeightEntry[];
  lifetimeToApply: LifetimeRecord[];
  profileToApply: UserProfile | null;
  settingsToApply: BackupSettings | null;
  duplicates: number;
  renamedCopies: number;
}

export function planImport(
  existing: ImportSource,
  incoming: ImportIncoming,
): ImportPlan {
  const workoutsToAdd: Workout[] = [];
  let duplicates = 0;
  let renamedCopies = 0;

  for (const inc of incoming.workouts) {
    const match = existing.workouts.find((w) => w.id === inc.id);
    if (!match) {
      workoutsToAdd.push(inc);
    } else if (deepEqual(match, inc)) {
      duplicates += 1;
    } else {
      workoutsToAdd.push({
        ...inc,
        id: crypto.randomUUID(),
        name: appendNameSuffix(inc.name, " (imported)"),
      });
      renamedCopies += 1;
    }
  }

  const existingHistoryIds = new Set(existing.history.map((e) => e.id));
  const entriesToAdd: HistoryEntry[] = [];
  for (const inc of incoming.history) {
    if (existingHistoryIds.has(inc.id)) {
      duplicates += 1;
    } else {
      entriesToAdd.push(inc);
    }
  }

  const existingMeasurements = new Map(
    (existing.measurements ?? []).map((entry) => [entry.date, entry]),
  );
  const measurementsToApply: WeightEntry[] = [];
  for (const inc of incoming.measurements ?? []) {
    const current = existingMeasurements.get(inc.date);
    if (!current) {
      measurementsToApply.push(inc);
    } else if (inc.updatedAt > current.updatedAt) {
      measurementsToApply.push(inc);
    } else {
      duplicates += 1;
    }
  }

  const existingLifetime = existing.lifetime ?? [];
  const existingById = new Map(
    existingLifetime.map((record) => [record.id, record]),
  );
  const lifetimeToApply = mergeLifetimeRecords(
    existingLifetime,
    incoming.lifetime ?? [],
  ).filter(
    (record) => !deepEqual(existingById.get(record.id), record),
  );

  const profileToApply =
    incoming.profile &&
    (incoming.profile.updatedAt ?? 0) > (existing.profile?.updatedAt ?? 0)
      ? incoming.profile
      : null;

  return {
    workoutsToAdd,
    entriesToAdd,
    measurementsToApply,
    lifetimeToApply,
    profileToApply,
    settingsToApply: incoming.settings ?? null,
    duplicates,
    renamedCopies,
  };
}

export function backupFileName(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `tabata-backup-${y}-${m}-${d}.json`;
}
