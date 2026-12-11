import type { HistoryEntry } from "@/features/history/types/types";
import type { LifetimeRecord } from "@/features/lifetime/types/types";
import { mergeLifetimeRecords } from "@/features/lifetime/stats";
import type {
  UserProfile,
  WeightEntry,
} from "@/features/profile/types/types";
import type { Workout } from "@/features/workouts/types/types";
import { sortMeasurements } from "@/features/profile/measurements";

export interface SyncSnapshot {
  profile: UserProfile;
  workouts: Workout[];
  history: HistoryEntry[];
  measurements: WeightEntry[];
  lifetime: LifetimeRecord[];
}

function newerProfile(local: UserProfile, remote: UserProfile): UserProfile {
  const localAt = local.updatedAt ?? 0;
  const remoteAt = remote.updatedAt ?? 0;
  const newer = localAt >= remoteAt ? local : remote;
  const older = newer === local ? remote : local;

  const pick = <T>(next: T | null | undefined, prev: T | null | undefined) =>
    next !== undefined ? next : (prev ?? null);

  return {
    ...older,
    ...newer,
    displayName: pick(newer.displayName, older.displayName),
    email: pick(newer.email, older.email),
    photoURL: pick(newer.photoURL, older.photoURL),
    heightCm: pick(newer.heightCm, older.heightCm),
    gender: pick(newer.gender, older.gender),
    dateOfBirth: pick(newer.dateOfBirth, older.dateOfBirth),
    targetWeightKg: pick(newer.targetWeightKg, older.targetWeightKg),
    goal: pick(newer.goal, older.goal),
    units: newer.units ?? older.units,
    updatedAt: Math.max(localAt, remoteAt),
  };
}

export function mergeWorkouts(
  local: Workout[],
  remote: Workout[],
): Workout[] {
  const remoteById = new Map(remote.map((workout) => [workout.id, workout]));
  const seen = new Set<string>();
  const merged: Workout[] = [];

  for (const workout of local) {
    const cloud = remoteById.get(workout.id);
    const winner =
      !cloud || (workout.updatedAt ?? 0) >= (cloud.updatedAt ?? 0)
        ? workout
        : cloud;
    merged.push(winner);
    seen.add(workout.id);
  }

  for (const workout of remote) {
    if (!seen.has(workout.id)) merged.push(workout);
  }

  return merged;
}

export function mergeHistory(
  local: HistoryEntry[],
  remote: HistoryEntry[],
): HistoryEntry[] {
  const seen = new Set<string>();
  const merged: HistoryEntry[] = [];

  for (const entry of local) {
    if (seen.has(entry.id)) continue;
    merged.push(entry);
    seen.add(entry.id);
  }

  for (const entry of remote) {
    if (seen.has(entry.id)) continue;
    merged.push(entry);
    seen.add(entry.id);
  }

  merged.sort((a, b) => b.completedAt - a.completedAt);
  return merged.slice(0, 1000);
}

export function mergeMeasurements(
  local: WeightEntry[],
  remote: WeightEntry[],
): WeightEntry[] {
  const byDate = new Map<string, WeightEntry>();

  for (const entry of [...local, ...remote]) {
    const existing = byDate.get(entry.date);
    if (!existing || entry.updatedAt >= existing.updatedAt) {
      byDate.set(entry.date, entry);
    }
  }

  return sortMeasurements([...byDate.values()]);
}

export function mergeProfile(
  local: UserProfile,
  remote: UserProfile | null,
): UserProfile {
  if (!remote) return local;
  return newerProfile(local, remote);
}

export function mergeSnapshot(
  local: SyncSnapshot,
  remote: Omit<SyncSnapshot, "profile"> & { profile: UserProfile | null },
): SyncSnapshot {
  return {
    profile: mergeProfile(local.profile, remote.profile),
    workouts: mergeWorkouts(local.workouts, remote.workouts),
    history: mergeHistory(local.history, remote.history),
    measurements: mergeMeasurements(local.measurements, remote.measurements),
    lifetime: mergeLifetimeRecords(local.lifetime, remote.lifetime),
  };
}
