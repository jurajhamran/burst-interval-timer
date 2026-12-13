import { describe, it, expect } from "vitest";
import {
  diffTombstones,
  mergeTombstones,
  parseTombstoneDocId,
  pruneTombstones,
  resolveTombstones,
  tombstoneDocId,
  TOMBSTONE_TTL_MS,
  type Tombstone,
} from "@/features/sync/tombstones";
import { mergeSnapshot } from "@/features/sync/merge";
import type { Workout } from "@/features/workouts/types/types";
import type { HistoryEntry } from "@/features/history/types/types";
import type { WeightEntry } from "@/features/profile/types/types";

const NOW = 10_000_000;

function tombstone(
  kind: Tombstone["kind"],
  id: string,
  deletedAt: number,
): Tombstone {
  return { kind, id, deletedAt };
}

function workout(id: string, name: string, updatedAt = 0): Workout {
  return {
    id,
    name,
    rounds: 2,
    items: [{ id: `${id}-item`, type: "work", label: "Squat", duration: 20 }],
    prepare: { enabled: false, duration: 5 },
    roundRest: { enabled: false, duration: 30 },
    skipLastRest: false,
    updatedAt,
  };
}

function history(id: string, completedAt: number): HistoryEntry {
  return {
    id,
    workoutId: "w1",
    workoutName: "Test",
    completedAt,
    durationSeconds: 60,
    rounds: 2,
  };
}

function weight(date: string, weightKg: number, updatedAt = 0): WeightEntry {
  return { date, weightKg, updatedAt };
}

describe("tombstones", () => {
  it("merges by key and keeps the newest deletion", () => {
    const merged = mergeTombstones(
      [tombstone("workout", "a", 10), tombstone("history", "h1", 20)],
      [tombstone("workout", "a", 30), tombstone("measurement", "2026-01-01", 5)],
      NOW,
    );

    expect(merged).toEqual([
      tombstone("history", "h1", 20),
      tombstone("measurement", "2026-01-01", 5),
      tombstone("workout", "a", 30),
    ]);
  });

  it("drops tombstones older than the TTL", () => {
    const pruned = pruneTombstones(
      [
        tombstone("workout", "old", NOW - TOMBSTONE_TTL_MS - 1),
        tombstone("workout", "edge", NOW - TOMBSTONE_TTL_MS),
      ],
      NOW,
    );
    expect(pruned.map((item) => item.id)).toEqual(["edge"]);
  });

  it("cap keeps the newest tombstones", () => {
    const many = Array.from({ length: 2100 }, (_, index) =>
      tombstone("workout", `w${index}`, index + 1),
    );
    const pruned = pruneTombstones(many, 100_000);
    expect(pruned).toHaveLength(2000);
    expect(pruned.some((item) => item.id === "w0")).toBe(false);
    expect(pruned.some((item) => item.id === "w2099")).toBe(true);
  });

  it("drops older items but keeps an edit made after the deletion", () => {
    const tombstones = [tombstone("workout", "a", 100)];

    const deleted = resolveTombstones(
      [workout("a", "Old", 50), workout("b", "Other", 50)],
      tombstones,
      "workout",
      (item) => item.id,
      (item) => item.updatedAt ?? 0,
    );
    expect(deleted.items.map((item) => item.id)).toEqual(["b"]);
    expect(deleted.tombstones).toHaveLength(1);

    const edited = resolveTombstones(
      [workout("a", "New", 200)],
      tombstones,
      "workout",
      (item) => item.id,
      (item) => item.updatedAt ?? 0,
    );
    expect(edited.items.map((item) => item.id)).toEqual(["a"]);
    expect(edited.tombstones).toEqual([]);
  });

  it("diffs added, updated and removed records", () => {
    const diff = diffTombstones(
      [tombstone("workout", "a", 10), tombstone("history", "h1", 20)],
      [tombstone("workout", "a", 30), tombstone("measurement", "d", 5)],
    );
    expect(diff.added).toEqual([tombstone("measurement", "d", 5)]);
    expect(diff.updated).toEqual([tombstone("workout", "a", 30)]);
    expect(diff.removed).toEqual([tombstone("history", "h1", 20)]);
  });

  it("round trips Firestore document ids", () => {
    const key = { kind: "measurement" as const, id: "2026-01-01" };
    expect(parseTombstoneDocId(tombstoneDocId(key))).toEqual(key);
    expect(parseTombstoneDocId("unknown:x")).toBeNull();
    expect(parseTombstoneDocId("workout")).toBeNull();
  });
});

describe("mergeSnapshot tombstones", () => {
  const now = Date.now();

  it("removes deleted remote items from every collection", () => {
    const merged = mergeSnapshot(
      {
        profile: {
          units: "metric",
          updatedAt: 0,
        },
        workouts: [],
        history: [],
        measurements: [],
        lifetime: [],
        tombstones: [
          tombstone("workout", "a", now - 200),
          tombstone("history", "h1", now - 300),
          tombstone("measurement", "2026-01-01", now - 100),
        ],
      },
      {
        profile: null,
        workouts: [
          workout("a", "Deleted", now - 500),
          workout("b", "Kept", now - 500),
        ],
        history: [history("h1", now - 500), history("h2", now - 50)],
        measurements: [weight("2026-01-01", 80, now - 500)],
        lifetime: [],
        tombstones: [],
      },
    );

    expect(merged.workouts.map((item) => item.id)).toEqual(["b"]);
    expect(merged.history.map((item) => item.id)).toEqual(["h2"]);
    expect(merged.measurements).toEqual([]);
    expect(merged.tombstones.map((item) => item.id).sort()).toEqual([
      "2026-01-01",
      "a",
      "h1",
    ]);
  });

  it("lets a newer local edit win and removes its tombstone", () => {
    const merged = mergeSnapshot(
      {
        profile: {
          units: "metric",
          updatedAt: 0,
        },
        workouts: [workout("a", "Edited", now - 100)],
        history: [history("h1", now - 100)],
        measurements: [weight("2026-01-01", 80, now - 100)],
        lifetime: [],
        tombstones: [
          tombstone("workout", "a", now - 200),
          tombstone("history", "h1", now - 200),
          tombstone("measurement", "2026-01-01", now - 200),
        ],
      },
      {
        profile: null,
        workouts: [workout("a", "Cloud", now - 500)],
        history: [history("h1", now - 500)],
        measurements: [weight("2026-01-01", 70, now - 500)],
        lifetime: [],
        tombstones: [],
      },
    );

    expect(merged.workouts[0].name).toBe("Edited");
    expect(merged.history[0].completedAt).toBe(now - 100);
    expect(merged.measurements[0].weightKg).toBe(80);
    expect(merged.tombstones).toEqual([]);
  });
});
