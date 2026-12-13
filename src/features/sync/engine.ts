import type { Firestore } from "firebase/firestore";
import type { HistoryEntry } from "@/features/history/types/types";
import { useHistoryStore } from "@/features/history/store";
import type { LifetimeRecord } from "@/features/lifetime/types/types";
import { useLifetimeStore } from "@/features/lifetime/store";
import type {
  UserProfile,
  WeightEntry,
} from "@/features/profile/types/types";
import { useProfileStore } from "@/features/profile/store";
import { useAuthStore } from "@/features/auth/store";
import { getFirebaseClient } from "@/features/auth/firebaseClient";
import { toast } from "@/features/toast/store";
import type { Workout } from "@/features/workouts/types/types";
import { useWorkoutsStore } from "@/features/workouts/store";
import { diffByDate, diffById } from "./diff";
import {
  deleteHistoryEntry,
  deleteMeasurement,
  deleteTombstone,
  deleteWorkout,
  fetchCloudData,
  subscribeCloudData,
  writeHistoryEntry,
  writeLifetimeRecord,
  writeMeasurement,
  writeMergedData,
  writeProfile,
  writeTombstone,
  writeWorkout,
} from "./firestore";
import { mergeSnapshot, type SyncSnapshot } from "./merge";
import { useSyncStore } from "./store";
import { useTombstoneStore } from "./tombstoneStore";
import {
  diffTombstones,
  tombstoneKey,
  type Tombstone,
  type TombstoneKey,
} from "./tombstones";

let activeUid: string | null = null;
let activeDb: Firestore | null = null;
let stopFns: (() => void)[] = [];
let applyingRemote = false;
let errorNotified = false;

const pendingWorkouts = new Map<string, Workout | null>();
const pendingHistory = new Map<string, HistoryEntry | null>();
const pendingMeasurements = new Map<string, WeightEntry | null>();
const pendingLifetime = new Map<string, LifetimeRecord>();
const pendingTombstones = new Map<string, Tombstone | null>();
let pendingProfile: UserProfile | null = null;

let workoutTimer: ReturnType<typeof setTimeout> | null = null;
let historyTimer: ReturnType<typeof setTimeout> | null = null;
let measurementTimer: ReturnType<typeof setTimeout> | null = null;
let lifetimeTimer: ReturnType<typeof setTimeout> | null = null;
let tombstoneTimer: ReturnType<typeof setTimeout> | null = null;
let profileTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Firestore writes that are already running. `stopSync` awaits these so account
 * deletion cannot race a late write into recreated documents.
 */
const pendingOperations = new Set<Promise<unknown>>();

function track<T>(operation: Promise<T>): Promise<T> {
  pendingOperations.add(operation);
  void operation.then(
    () => pendingOperations.delete(operation),
    () => pendingOperations.delete(operation),
  );
  return operation;
}

function localSnapshot(): SyncSnapshot {
  return {
    profile: useProfileStore.getState().profile,
    workouts: useWorkoutsStore.getState().workouts,
    history: useHistoryStore.getState().entries,
    measurements: useProfileStore.getState().measurements,
    lifetime: useLifetimeStore.getState().devices,
    tombstones: useTombstoneStore.getState().records,
  };
}

function applySnapshot(snapshot: SyncSnapshot): void {
  applyingRemote = true;
  try {
    useWorkoutsStore.setState({ workouts: snapshot.workouts });
    useHistoryStore.setState({ entries: snapshot.history });
    useProfileStore.getState().applyProfile(snapshot.profile);
    useProfileStore.getState().applyMeasurements(snapshot.measurements);
    useLifetimeStore.getState().applyDevices(snapshot.lifetime);
    useTombstoneStore.getState().applyTombstones(snapshot.tombstones);
  } finally {
    applyingRemote = false;
  }
}

function markSynced(): void {
  useSyncStore.getState().setStatus("synced", Date.now());
}

function handleSyncError(error: unknown): void {
  const message =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message: unknown }).message)
      : "Cloud sync failed.";
  useSyncStore.getState().setStatus("error", null, message);
  if (!errorNotified) {
    errorNotified = true;
    toast.error(
      "Cloud sync failed. Changes stay on this device and retry next sign-in.",
    );
  }
}

function schedule(
  timer: ReturnType<typeof setTimeout> | null,
  flush: () => void,
): ReturnType<typeof setTimeout> {
  if (timer) clearTimeout(timer);
  return setTimeout(flush, 400);
}

function queueWorkout(workout: Workout): void {
  pendingWorkouts.set(workout.id, workout);
  workoutTimer = schedule(workoutTimer, () => {
    workoutTimer = null;
    void track(flushWorkouts());
  });
}

function queueWorkoutDelete(id: string): void {
  pendingWorkouts.set(id, null);
  workoutTimer = schedule(workoutTimer, () => {
    workoutTimer = null;
    void track(flushWorkouts());
  });
  useTombstoneStore
    .getState()
    .addTombstones([{ kind: "workout", id, deletedAt: Date.now() }]);
}

async function flushWorkouts(): Promise<void> {
  const db = activeDb;
  const uid = activeUid;
  if (!db || !uid) return;
  const entries = [...pendingWorkouts.entries()];
  pendingWorkouts.clear();
  try {
    for (const [id, workout] of entries) {
      if (workout) await writeWorkout(db, uid, workout);
      else await deleteWorkout(db, uid, id);
    }
    markSynced();
  } catch (error) {
    handleSyncError(error);
  }
}

function queueHistory(entry: HistoryEntry): void {
  pendingHistory.set(entry.id, entry);
  historyTimer = schedule(historyTimer, () => {
    historyTimer = null;
    void track(flushHistory());
  });
}

function queueHistoryDelete(id: string): void {
  pendingHistory.set(id, null);
  historyTimer = schedule(historyTimer, () => {
    historyTimer = null;
    void track(flushHistory());
  });
  useTombstoneStore
    .getState()
    .addTombstones([{ kind: "history", id, deletedAt: Date.now() }]);
}

async function flushHistory(): Promise<void> {
  const db = activeDb;
  const uid = activeUid;
  if (!db || !uid) return;
  const entries = [...pendingHistory.entries()];
  pendingHistory.clear();
  try {
    for (const [id, entry] of entries) {
      if (entry) await writeHistoryEntry(db, uid, entry);
      else await deleteHistoryEntry(db, uid, id);
    }
    markSynced();
  } catch (error) {
    handleSyncError(error);
  }
}

function queueMeasurement(entry: WeightEntry): void {
  pendingMeasurements.set(entry.date, entry);
  measurementTimer = schedule(measurementTimer, () => {
    measurementTimer = null;
    void track(flushMeasurements());
  });
}

function queueMeasurementDelete(date: string): void {
  pendingMeasurements.set(date, null);
  measurementTimer = schedule(measurementTimer, () => {
    measurementTimer = null;
    void track(flushMeasurements());
  });
  useTombstoneStore
    .getState()
    .addTombstones([{ kind: "measurement", id: date, deletedAt: Date.now() }]);
}

async function flushMeasurements(): Promise<void> {
  const db = activeDb;
  const uid = activeUid;
  if (!db || !uid) return;
  const entries = [...pendingMeasurements.entries()];
  pendingMeasurements.clear();
  try {
    for (const [date, entry] of entries) {
      if (entry) await writeMeasurement(db, uid, entry);
      else await deleteMeasurement(db, uid, date);
    }
    markSynced();
  } catch (error) {
    handleSyncError(error);
  }
}

function queueLifetime(record: LifetimeRecord): void {
  pendingLifetime.set(record.id, record);
  lifetimeTimer = schedule(lifetimeTimer, () => {
    lifetimeTimer = null;
    void track(flushLifetime());
  });
}

async function flushLifetime(): Promise<void> {
  const db = activeDb;
  const uid = activeUid;
  if (!db || !uid) return;
  const records = [...pendingLifetime.values()];
  pendingLifetime.clear();
  try {
    for (const record of records) {
      await writeLifetimeRecord(db, uid, record);
    }
    markSynced();
  } catch (error) {
    handleSyncError(error);
  }
}

function queueTombstone(tombstone: Tombstone): void {
  pendingTombstones.set(tombstoneKey(tombstone), tombstone);
  tombstoneTimer = schedule(tombstoneTimer, () => {
    tombstoneTimer = null;
    void track(flushTombstones());
  });
}

function queueTombstoneDelete(tombstone: Tombstone): void {
  pendingTombstones.set(tombstoneKey(tombstone), null);
  tombstoneTimer = schedule(tombstoneTimer, () => {
    tombstoneTimer = null;
    void track(flushTombstones());
  });
}

async function flushTombstones(): Promise<void> {
  const db = activeDb;
  const uid = activeUid;
  if (!db || !uid) return;
  const entries = [...pendingTombstones.entries()];
  pendingTombstones.clear();
  try {
    for (const [key, tombstone] of entries) {
      if (tombstone) await writeTombstone(db, uid, tombstone);
      else await deleteTombstone(db, uid, key);
    }
    markSynced();
  } catch (error) {
    handleSyncError(error);
  }
}

function queueProfile(profile: UserProfile): void {
  pendingProfile = profile;
  profileTimer = schedule(profileTimer, () => {
    profileTimer = null;
    void track(flushProfile());
  });
}

async function flushProfile(): Promise<void> {
  const db = activeDb;
  const uid = activeUid;
  const profile = pendingProfile;
  pendingProfile = null;
  if (!db || !uid || !profile) return;
  try {
    await writeProfile(db, uid, profile);
    markSynced();
  } catch (error) {
    handleSyncError(error);
  }
}

function subscribeLocalStores(): (() => void)[] {
  const unsubWorkouts = useWorkoutsStore.subscribe((state, previous) => {
    if (applyingRemote || state.workouts === previous.workouts) return;
    const diff = diffById(previous.workouts, state.workouts);
    for (const workout of [...diff.added, ...diff.updated]) {
      queueWorkout(workout);
    }
    for (const id of diff.removed) queueWorkoutDelete(id);
  });

  const unsubHistory = useHistoryStore.subscribe((state, previous) => {
    if (applyingRemote || state.entries === previous.entries) return;
    const diff = diffById(previous.entries, state.entries);
    for (const entry of [...diff.added, ...diff.updated]) {
      queueHistory(entry);
    }
    for (const id of diff.removed) queueHistoryDelete(id);
  });

  const unsubProfile = useProfileStore.subscribe((state, previous) => {
    if (applyingRemote) return;
    if (state.profile !== previous.profile) {
      queueProfile(state.profile);
    }
    if (state.measurements !== previous.measurements) {
      const diff = diffByDate(previous.measurements, state.measurements);
      for (const entry of [...diff.added, ...diff.updated]) {
        queueMeasurement(entry);
      }
      for (const date of diff.removed) queueMeasurementDelete(date);
    }
  });

  const unsubLifetime = useLifetimeStore.subscribe((state, previous) => {
    if (applyingRemote || state.devices === previous.devices) return;
    const diff = diffById(previous.devices, state.devices);
    for (const record of [...diff.added, ...diff.updated]) {
      queueLifetime(record);
    }
  });

  const unsubTombstones = useTombstoneStore.subscribe((state, previous) => {
    if (applyingRemote || state.records === previous.records) return;
    const diff = diffTombstones(previous.records, state.records);
    for (const tombstone of [...diff.added, ...diff.updated]) {
      queueTombstone(tombstone);
    }
    for (const tombstone of diff.removed) {
      queueTombstoneDelete(tombstone);
    }
  });

  return [
    unsubWorkouts,
    unsubHistory,
    unsubProfile,
    unsubLifetime,
    unsubTombstones,
  ];
}

function cloudHandlers() {
  return {
    onProfile: (profile: UserProfile) => {
      const local = useProfileStore.getState().profile;
      if ((local.updatedAt ?? 0) > (profile.updatedAt ?? 0)) {
        queueProfile(local);
        return;
      }
      if (JSON.stringify(local) === JSON.stringify(profile)) return;

      applyingRemote = true;
      try {
        useProfileStore.getState().applyProfile(profile);
        const authUser = useAuthStore.getState().user;
        if (authUser) useProfileStore.getState().applyAuthUser(authUser);
      } finally {
        applyingRemote = false;
      }
    },
    onWorkout: (workout: Workout) => {
      const state = useWorkoutsStore.getState();
      const existing = state.workouts.find((item) => item.id === workout.id);
      if (
        existing &&
        (existing.updatedAt ?? 0) > (workout.updatedAt ?? 0)
      ) {
        queueWorkout(existing);
        return;
      }
      if (existing && JSON.stringify(existing) === JSON.stringify(workout)) {
        return;
      }

      applyingRemote = true;
      try {
        useWorkoutsStore.setState({
          workouts: existing
            ? state.workouts.map((item) =>
                item.id === workout.id ? workout : item,
              )
            : [...state.workouts, workout],
        });
      } finally {
        applyingRemote = false;
      }
    },
    onWorkoutRemoved: (id: string) => {
      const state = useWorkoutsStore.getState();
      if (!state.workouts.some((workout) => workout.id === id)) return;
      applyingRemote = true;
      try {
        useWorkoutsStore.setState({
          workouts: state.workouts.filter((workout) => workout.id !== id),
        });
      } finally {
        applyingRemote = false;
      }
    },
    onHistory: (entry: HistoryEntry) => {
      const state = useHistoryStore.getState();
      const existing = state.entries.find((item) => item.id === entry.id);
      if (existing && JSON.stringify(existing) === JSON.stringify(entry)) {
        return;
      }
      applyingRemote = true;
      try {
        const entries = [
          entry,
          ...state.entries.filter((item) => item.id !== entry.id),
        ]
          .sort((a, b) => b.completedAt - a.completedAt)
          .slice(0, 1000);
        useHistoryStore.setState({ entries });
      } finally {
        applyingRemote = false;
      }
    },
    onHistoryRemoved: (id: string) => {
      const state = useHistoryStore.getState();
      if (!state.entries.some((entry) => entry.id === id)) return;
      applyingRemote = true;
      try {
        useHistoryStore.setState({
          entries: state.entries.filter((entry) => entry.id !== id),
        });
      } finally {
        applyingRemote = false;
      }
    },
    onMeasurement: (entry: WeightEntry) => {
      const local = useProfileStore
        .getState()
        .measurements.find((item) => item.date === entry.date);
      if (local && local.updatedAt > entry.updatedAt) {
        queueMeasurement(local);
        return;
      }
      if (local && JSON.stringify(local) === JSON.stringify(entry)) return;

      applyingRemote = true;
      try {
        useProfileStore.getState().applyMeasurement(entry);
      } finally {
        applyingRemote = false;
      }
    },
    onMeasurementRemoved: (date: string) => {
      const exists = useProfileStore
        .getState()
        .measurements.some((entry) => entry.date === date);
      if (!exists) return;
      applyingRemote = true;
      try {
        useProfileStore.getState().deleteMeasurement(date);
      } finally {
        applyingRemote = false;
      }
    },
    onLifetime: (record: LifetimeRecord) => {
      const existing = useLifetimeStore
        .getState()
        .devices.find((device) => device.id === record.id);
      if (existing && JSON.stringify(existing) === JSON.stringify(record)) {
        return;
      }

      applyingRemote = true;
      try {
        useLifetimeStore.getState().applyDevices([record]);
      } finally {
        applyingRemote = false;
      }

      // Counters merge by highest value, so the local result can be ahead of
      // the incoming document (for example after two devices were offline).
      // Push the merged record back when that happens.
      const merged = useLifetimeStore
        .getState()
        .devices.find((device) => device.id === record.id);
      if (merged && JSON.stringify(merged) !== JSON.stringify(record)) {
        queueLifetime(merged);
      }
    },
    onTombstone: (tombstone: Tombstone) => {
      if (tombstone.kind === "workout") {
        const existing = useWorkoutsStore
          .getState()
          .workouts.find((workout) => workout.id === tombstone.id);
        applyingRemote = true;
        try {
          if (existing && (existing.updatedAt ?? 0) > tombstone.deletedAt) {
            useTombstoneStore.getState().removeTombstonesFor([tombstone]);
            queueTombstoneDelete(tombstone);
            queueWorkout(existing);
          } else {
            useTombstoneStore.getState().applyTombstones([tombstone]);
            if (existing) {
              useWorkoutsStore.setState({
                workouts: useWorkoutsStore
                  .getState()
                  .workouts.filter((workout) => workout.id !== tombstone.id),
              });
            }
          }
        } finally {
          applyingRemote = false;
        }
        return;
      }

      if (tombstone.kind === "history") {
        const existing = useHistoryStore
          .getState()
          .entries.find((entry) => entry.id === tombstone.id);
        applyingRemote = true;
        try {
          if (existing && existing.completedAt > tombstone.deletedAt) {
            useTombstoneStore.getState().removeTombstonesFor([tombstone]);
            queueTombstoneDelete(tombstone);
            queueHistory(existing);
          } else {
            useTombstoneStore.getState().applyTombstones([tombstone]);
            if (existing) {
              useHistoryStore.setState({
                entries: useHistoryStore
                  .getState()
                  .entries.filter((entry) => entry.id !== tombstone.id),
              });
            }
          }
        } finally {
          applyingRemote = false;
        }
        return;
      }

      const existing = useProfileStore
        .getState()
        .measurements.find((entry) => entry.date === tombstone.id);
      applyingRemote = true;
      try {
        if (existing && existing.updatedAt > tombstone.deletedAt) {
          useTombstoneStore.getState().removeTombstonesFor([tombstone]);
          queueTombstoneDelete(tombstone);
          queueMeasurement(existing);
        } else {
          useTombstoneStore.getState().applyTombstones([tombstone]);
          if (existing) {
            useProfileStore.getState().deleteMeasurement(tombstone.id);
          }
        }
      } finally {
        applyingRemote = false;
      }
    },
    onTombstoneRemoved: (key: TombstoneKey) => {
      applyingRemote = true;
      try {
        useTombstoneStore.getState().removeTombstonesFor([key]);
      } finally {
        applyingRemote = false;
      }
    },
    onError: handleSyncError,
  };
}

async function runStartSync(uid: string): Promise<void> {
  if (activeUid === uid && activeDb) return;
  stopSyncInternal();

  activeUid = uid;
  errorNotified = false;
  useSyncStore.getState().setStatus("syncing");

  try {
    const client = await getFirebaseClient();
    if (!client) {
      activeUid = null;
      useSyncStore.getState().setStatus("unavailable");
      return;
    }
    if (activeUid !== uid) return;
    activeDb = client.db;

    const remote = await fetchCloudData(client.db, uid);
    if (activeUid !== uid) return;

    useTombstoneStore.getState().prune();
    const local = localSnapshot();
    const merged = mergeSnapshot(local, remote);
    applySnapshot(merged);

    await writeMergedData(client.db, uid, remote, merged);
    if (activeUid !== uid) return;

    const unsubscribeCloud = await subscribeCloudData(
      client.db,
      uid,
      cloudHandlers(),
    );
    if (activeUid !== uid) {
      unsubscribeCloud();
      return;
    }

    stopFns = [unsubscribeCloud, ...subscribeLocalStores()];
    markSynced();
  } catch (error) {
    handleSyncError(error);
  }
}

function stopSyncInternal(): void {
  for (const unsubscribe of stopFns) unsubscribe();
  stopFns = [];
  if (workoutTimer) clearTimeout(workoutTimer);
  if (historyTimer) clearTimeout(historyTimer);
  if (measurementTimer) clearTimeout(measurementTimer);
  if (lifetimeTimer) clearTimeout(lifetimeTimer);
  if (tombstoneTimer) clearTimeout(tombstoneTimer);
  if (profileTimer) clearTimeout(profileTimer);
  workoutTimer = null;
  historyTimer = null;
  measurementTimer = null;
  lifetimeTimer = null;
  tombstoneTimer = null;
  profileTimer = null;
  pendingWorkouts.clear();
  pendingHistory.clear();
  pendingMeasurements.clear();
  pendingLifetime.clear();
  pendingTombstones.clear();
  pendingProfile = null;
  activeUid = null;
  activeDb = null;
  applyingRemote = false;
  useSyncStore.getState().setStatus("idle");
}

/**
 * Stops sync and waits for Firestore writes that were already in flight, so a
 * caller can safely delete cloud data afterwards.
 */
export async function stopSync(): Promise<void> {
  stopSyncInternal();
  await Promise.allSettled([...pendingOperations]);
}

export function startSync(uid: string): Promise<void> {
  return track(runStartSync(uid));
}
