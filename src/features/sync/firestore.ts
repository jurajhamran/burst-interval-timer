import type { Firestore } from "firebase/firestore";
import type { HistoryEntry } from "@/features/history/types/types";
import { normalizeEntry } from "@/features/history/store";
import type { LifetimeRecord } from "@/features/lifetime/types/types";
import { normalizeLifetimeRecord } from "@/features/lifetime/store";
import type {
  UserProfile,
  WeightEntry,
} from "@/features/profile/types/types";
import {
  UserProfileSchema,
  WeightEntrySchema,
} from "@/features/profile/types/types";
import type { Workout } from "@/features/workouts/types/types";
import { normalizeWorkout } from "@/features/workouts/store";
import type { SyncSnapshot } from "./merge";
import { diffByDate, diffById } from "./diff";
import {
  diffTombstones,
  normalizeTombstone,
  parseTombstoneDocId,
  tombstoneDocId,
  type Tombstone,
} from "./tombstones";

export interface CloudData {
  profile: UserProfile | null;
  workouts: Workout[];
  history: HistoryEntry[];
  measurements: WeightEntry[];
  lifetime: LifetimeRecord[];
  tombstones: Tombstone[];
}

const WORKOUTS = "workouts";
const HISTORY = "history";
const MEASUREMENTS = "measurements";
const LIFETIME = "lifetime";
const TOMBSTONES = "tombstones";

/** Firestore rejects `undefined` field values, so remove them recursively. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, stripUndefined(item)]),
    ) as T;
  }
  return value;
}

export async function fetchCloudData(
  db: Firestore,
  uid: string,
): Promise<CloudData> {
  const { collection, doc, getDoc, getDocs } = await import(
    "firebase/firestore"
  );

  const [
    profileSnap,
    workoutsSnap,
    historySnap,
    measurementsSnap,
    lifetimeSnap,
    tombstonesSnap,
  ] = await Promise.all([
    getDoc(doc(db, "users", uid)),
    getDocs(collection(db, "users", uid, WORKOUTS)),
    getDocs(collection(db, "users", uid, HISTORY)),
    getDocs(collection(db, "users", uid, MEASUREMENTS)),
    getDocs(collection(db, "users", uid, LIFETIME)),
    getDocs(collection(db, "users", uid, TOMBSTONES)),
  ]);

  const profileResult = profileSnap.exists()
    ? UserProfileSchema.safeParse(profileSnap.data())
    : null;

  const workouts: Workout[] = [];
  for (const item of workoutsSnap.docs) {
    const workout = normalizeWorkout({ ...item.data(), id: item.id });
    if (workout) workouts.push(workout);
  }

  const history: HistoryEntry[] = [];
  for (const item of historySnap.docs) {
    const entry = normalizeEntry({ ...item.data(), id: item.id });
    if (entry) history.push(entry);
  }

  const measurements: WeightEntry[] = [];
  for (const item of measurementsSnap.docs) {
    const result = WeightEntrySchema.safeParse({
      ...item.data(),
      date: item.id,
    });
    if (result.success) measurements.push(result.data);
  }

  const lifetime: LifetimeRecord[] = [];
  for (const item of lifetimeSnap.docs) {
    const record = normalizeLifetimeRecord({
      ...item.data(),
      id: item.id,
    });
    if (record) lifetime.push(record);
  }

  const tombstones: Tombstone[] = [];
  for (const item of tombstonesSnap.docs) {
    const record = normalizeTombstone({
      ...item.data(),
      ...(parseTombstoneDocId(item.id) ?? {}),
    });
    if (record) tombstones.push(record);
  }

  return {
    profile: profileResult?.success ? profileResult.data : null,
    workouts,
    history,
    measurements,
    lifetime,
    tombstones,
  };
}

/**
 * Removes every document Burst stores for a user. Firestore does not cascade
 * deletes, so subcollections are emptied before the parent document. Stop sync
 * first so no queued write can recreate the data.
 */
export async function deleteAllUserData(
  db: Firestore,
  uid: string,
): Promise<void> {
  const { collection, deleteDoc, doc, getDocs, writeBatch } = await import(
    "firebase/firestore"
  );

  for (const name of [
    WORKOUTS,
    HISTORY,
    MEASUREMENTS,
    LIFETIME,
    TOMBSTONES,
  ]) {
    const snapshot = await getDocs(collection(db, "users", uid, name));
    let batch = writeBatch(db);
    let pending = 0;

    for (const item of snapshot.docs) {
      batch.delete(item.ref);
      pending += 1;
      if (pending >= 450) {
        await batch.commit();
        batch = writeBatch(db);
        pending = 0;
      }
    }

    if (pending > 0) await batch.commit();
  }

  await deleteDoc(doc(db, "users", uid));
}

export async function writeMergedData(
  db: Firestore,
  uid: string,
  remote: CloudData,
  merged: SyncSnapshot,
): Promise<void> {
  const { doc, writeBatch } = await import("firebase/firestore");

  let batch = writeBatch(db);
  let count = 0;

  const flush = async () => {
    if (count === 0) return;
    await batch.commit();
    batch = writeBatch(db);
    count = 0;
  };

  const setDocument = async (
    path: string[],
    data: unknown,
    merge = false,
  ) => {
    const [first, ...rest] = path;
    const reference = doc(db, first, ...rest);
    const payload = stripUndefined(data) as Record<string, unknown>;
    if (merge) {
      batch.set(reference, payload, { merge: true });
    } else {
      batch.set(reference, payload);
    }
    count += 1;
    if (count >= 450) await flush();
  };

  const deleteDocument = async (path: string[]) => {
    const [first, ...rest] = path;
    batch.delete(doc(db, first, ...rest));
    count += 1;
    if (count >= 450) await flush();
  };

  const profileChanged =
    !remote.profile ||
    JSON.stringify(remote.profile) !== JSON.stringify(merged.profile);
  if (profileChanged) {
    await setDocument(["users", uid], merged.profile, true);
  }

  const workoutDiff = diffById(remote.workouts, merged.workouts);
  for (const workout of [...workoutDiff.added, ...workoutDiff.updated]) {
    await setDocument(["users", uid, WORKOUTS, workout.id], workout);
  }
  for (const id of workoutDiff.removed) {
    await deleteDocument(["users", uid, WORKOUTS, id]);
  }

  const historyDiff = diffById(remote.history, merged.history);
  for (const entry of [...historyDiff.added, ...historyDiff.updated]) {
    await setDocument(["users", uid, HISTORY, entry.id], entry);
  }
  for (const id of historyDiff.removed) {
    await deleteDocument(["users", uid, HISTORY, id]);
  }

  const measurementDiff = diffByDate(remote.measurements, merged.measurements);
  for (const entry of [
    ...measurementDiff.added,
    ...measurementDiff.updated,
  ]) {
    await setDocument(
      ["users", uid, MEASUREMENTS, entry.date],
      entry,
    );
  }
  for (const date of measurementDiff.removed) {
    await deleteDocument(["users", uid, MEASUREMENTS, date]);
  }

  const lifetimeDiff = diffById(remote.lifetime, merged.lifetime);
  for (const record of [...lifetimeDiff.added, ...lifetimeDiff.updated]) {
    await setDocument(["users", uid, LIFETIME, record.id], record);
  }

  const tombstoneDiff = diffTombstones(remote.tombstones, merged.tombstones);
  for (const tombstone of [
    ...tombstoneDiff.added,
    ...tombstoneDiff.updated,
  ]) {
    await setDocument(
      ["users", uid, TOMBSTONES, tombstoneDocId(tombstone)],
      tombstone,
    );
  }
  for (const tombstone of tombstoneDiff.removed) {
    await deleteDocument([
      "users",
      uid,
      TOMBSTONES,
      tombstoneDocId(tombstone),
    ]);
  }

  await flush();
}

export async function writeProfile(
  db: Firestore,
  uid: string,
  profile: UserProfile,
): Promise<void> {
  const { doc, setDoc } = await import("firebase/firestore");
  await setDoc(doc(db, "users", uid), stripUndefined(profile), {
    merge: true,
  });
}

export async function writeWorkout(
  db: Firestore,
  uid: string,
  workout: Workout,
): Promise<void> {
  const { doc, setDoc } = await import("firebase/firestore");
  await setDoc(
    doc(db, "users", uid, WORKOUTS, workout.id),
    stripUndefined(workout),
  );
}

export async function deleteWorkout(
  db: Firestore,
  uid: string,
  id: string,
): Promise<void> {
  const { deleteDoc, doc } = await import("firebase/firestore");
  await deleteDoc(doc(db, "users", uid, WORKOUTS, id));
}

export async function writeHistoryEntry(
  db: Firestore,
  uid: string,
  entry: HistoryEntry,
): Promise<void> {
  const { doc, setDoc } = await import("firebase/firestore");
  await setDoc(
    doc(db, "users", uid, HISTORY, entry.id),
    stripUndefined(entry),
  );
}

export async function deleteHistoryEntry(
  db: Firestore,
  uid: string,
  id: string,
): Promise<void> {
  const { deleteDoc, doc } = await import("firebase/firestore");
  await deleteDoc(doc(db, "users", uid, HISTORY, id));
}

export async function writeMeasurement(
  db: Firestore,
  uid: string,
  entry: WeightEntry,
): Promise<void> {
  const { doc, setDoc } = await import("firebase/firestore");
  await setDoc(doc(db, "users", uid, MEASUREMENTS, entry.date), entry);
}

export async function deleteMeasurement(
  db: Firestore,
  uid: string,
  date: string,
): Promise<void> {
  const { deleteDoc, doc } = await import("firebase/firestore");
  await deleteDoc(doc(db, "users", uid, MEASUREMENTS, date));
}

export async function writeLifetimeRecord(
  db: Firestore,
  uid: string,
  record: LifetimeRecord,
): Promise<void> {
  const { doc, setDoc } = await import("firebase/firestore");
  await setDoc(doc(db, "users", uid, LIFETIME, record.id), record);
}

export async function writeTombstone(
  db: Firestore,
  uid: string,
  tombstone: Tombstone,
): Promise<void> {
  const { doc, setDoc } = await import("firebase/firestore");
  await setDoc(
    doc(db, "users", uid, TOMBSTONES, tombstoneDocId(tombstone)),
    tombstone,
  );
}

export async function deleteTombstone(
  db: Firestore,
  uid: string,
  key: string,
): Promise<void> {
  const { deleteDoc, doc } = await import("firebase/firestore");
  await deleteDoc(doc(db, "users", uid, TOMBSTONES, key));
}

export interface CloudHandlers {
  onProfile: (profile: UserProfile) => void;
  onWorkout: (workout: Workout) => void;
  onWorkoutRemoved: (id: string) => void;
  onHistory: (entry: HistoryEntry) => void;
  onHistoryRemoved: (id: string) => void;
  onMeasurement: (entry: WeightEntry) => void;
  onMeasurementRemoved: (date: string) => void;
  onLifetime: (record: LifetimeRecord) => void;
  onTombstone: (tombstone: Tombstone) => void;
  onTombstoneRemoved: (key: { kind: Tombstone["kind"]; id: string }) => void;
  onError: (error: unknown) => void;
}

export async function subscribeCloudData(
  db: Firestore,
  uid: string,
  handlers: CloudHandlers,
): Promise<() => void> {
  const { collection, doc, onSnapshot } = await import("firebase/firestore");
  const unsubscribers: (() => void)[] = [];

  unsubscribers.push(
    onSnapshot(
      doc(db, "users", uid),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const result = UserProfileSchema.safeParse(snapshot.data());
        if (result.success) handlers.onProfile(result.data);
      },
      handlers.onError,
    ),
  );

  unsubscribers.push(
    onSnapshot(
      collection(db, "users", uid, WORKOUTS),
      (snapshot) => {
        for (const change of snapshot.docChanges()) {
          if (change.type === "removed") {
            handlers.onWorkoutRemoved(change.doc.id);
            continue;
          }
          const workout = normalizeWorkout({
            ...change.doc.data(),
            id: change.doc.id,
          });
          if (workout) handlers.onWorkout(workout);
        }
      },
      handlers.onError,
    ),
  );

  unsubscribers.push(
    onSnapshot(
      collection(db, "users", uid, HISTORY),
      (snapshot) => {
        for (const change of snapshot.docChanges()) {
          if (change.type === "removed") {
            handlers.onHistoryRemoved(change.doc.id);
            continue;
          }
          const entry = normalizeEntry({
            ...change.doc.data(),
            id: change.doc.id,
          });
          if (entry) handlers.onHistory(entry);
        }
      },
      handlers.onError,
    ),
  );

  unsubscribers.push(
    onSnapshot(
      collection(db, "users", uid, MEASUREMENTS),
      (snapshot) => {
        for (const change of snapshot.docChanges()) {
          if (change.type === "removed") {
            handlers.onMeasurementRemoved(change.doc.id);
            continue;
          }
          const result = WeightEntrySchema.safeParse({
            ...change.doc.data(),
            date: change.doc.id,
          });
          if (result.success) handlers.onMeasurement(result.data);
        }
      },
      handlers.onError,
    ),
  );

  unsubscribers.push(
    onSnapshot(
      collection(db, "users", uid, LIFETIME),
      (snapshot) => {
        for (const change of snapshot.docChanges()) {
          if (change.type === "removed") continue;
          const record = normalizeLifetimeRecord({
            ...change.doc.data(),
            id: change.doc.id,
          });
          if (record) handlers.onLifetime(record);
        }
      },
      handlers.onError,
    ),
  );

  unsubscribers.push(
    onSnapshot(
      collection(db, "users", uid, TOMBSTONES),
      (snapshot) => {
        for (const change of snapshot.docChanges()) {
          if (change.type === "removed") {
            const key = parseTombstoneDocId(change.doc.id);
            if (key) handlers.onTombstoneRemoved(key);
            continue;
          }
          const tombstone = normalizeTombstone({
            ...change.doc.data(),
            ...(parseTombstoneDocId(change.doc.id) ?? {}),
          });
          if (tombstone) handlers.onTombstone(tombstone);
        }
      },
      handlers.onError,
    ),
  );

  return () => {
    for (const unsubscribe of unsubscribers) unsubscribe();
  };
}
