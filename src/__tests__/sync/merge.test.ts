import { describe, it, expect } from "vitest";
import {
  mergeHistory,
  mergeMeasurements,
  mergeProfile,
  mergeSnapshot,
  mergeWorkouts,
} from "@/features/sync/merge";
import type { HistoryEntry } from "@/features/history/types/types";
import type { LifetimeRecord } from "@/features/lifetime/types/types";
import type {
  UserProfile,
  WeightEntry,
} from "@/features/profile/types/types";
import type { Workout } from "@/features/workouts/types/types";

function workout(id: string, name: string, updatedAt?: number): Workout {
  return {
    id,
    name,
    rounds: 4,
    items: [{ id: `${id}-item`, type: "work", label: "Squat", duration: 20 }],
    prepare: { enabled: false, duration: 10 },
    roundRest: { enabled: false, duration: 10 },
    skipLastRest: false,
    ...(updatedAt === undefined ? {} : { updatedAt }),
  };
}

function history(id: string, completedAt: number): HistoryEntry {
  return {
    id,
    workoutId: `w-${id}`,
    workoutName: `Workout ${id}`,
    completedAt,
    durationSeconds: 60,
    rounds: 2,
  };
}

function weight(date: string, weightKg: number, updatedAt = 0): WeightEntry {
  return { date, weightKg, updatedAt };
}

function lifetime(
  id: string,
  sessions: number,
  seconds: number,
  updatedAt = 0,
): LifetimeRecord {
  return { id, sessions, seconds, updatedAt };
}

function profile(patch: Partial<UserProfile>): UserProfile {
  return {
    displayName: null,
    email: null,
    photoURL: null,
    heightCm: null,
    gender: null,
    dateOfBirth: null,
    targetWeightKg: null,
    units: "metric",
    updatedAt: 0,
    ...patch,
  };
}

describe("mergeWorkouts", () => {
  it("keeps the newest version of a workout", () => {
    const local = [workout("a", "Local", 200)];
    const remote = [workout("a", "Remote", 100)];
    expect(mergeWorkouts(local, remote)[0].name).toBe("Local");

    expect(
      mergeWorkouts([workout("a", "Local", 100)], [workout("a", "Remote", 200)])[0]
        .name,
    ).toBe("Remote");
  });

  it("treats missing updatedAt as oldest and prefers local on ties", () => {
    expect(
      mergeWorkouts([workout("a", "Local")], [workout("a", "Remote", 1)])[0].name,
    ).toBe("Remote");
    expect(
      mergeWorkouts([workout("a", "Local", 5)], [workout("a", "Remote", 5)])[0]
        .name,
    ).toBe("Local");
  });

  it("unions both libraries, preserving local order", () => {
    const merged = mergeWorkouts(
      [workout("a", "A", 1), workout("b", "B", 1)],
      [workout("b", "B remote", 0), workout("c", "C", 1)],
    );
    expect(merged.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(merged[1].name).toBe("B");
  });
});

describe("mergeHistory", () => {
  it("unions entries by id and sorts newest first", () => {
    const merged = mergeHistory(
      [history("a", 100), history("b", 300)],
      [history("b", 999), history("c", 200)],
    );
    expect(merged.map((item) => item.id)).toEqual(["b", "c", "a"]);
    expect(merged[0].completedAt).toBe(300);
  });

  it("caps the merged history at 1000 entries", () => {
    const local = Array.from({ length: 600 }, (_, index) =>
      history(`l-${index}`, index + 1),
    );
    const remote = Array.from({ length: 600 }, (_, index) =>
      history(`r-${index}`, index + 1000),
    );
    expect(mergeHistory(local, remote)).toHaveLength(1000);
  });
});

describe("mergeMeasurements", () => {
  it("keeps one entry per day, newest updatedAt wins", () => {
    const merged = mergeMeasurements(
      [weight("2024-01-01", 80, 10), weight("2024-01-02", 79, 10)],
      [weight("2024-01-01", 81, 20), weight("2024-01-03", 78, 5)],
    );
    expect(merged.map((item) => item.date)).toEqual([
      "2024-01-03",
      "2024-01-02",
      "2024-01-01",
    ]);
    expect(merged.find((item) => item.date === "2024-01-01")?.weightKg).toBe(81);
  });

  it("prefers remote when timestamps tie", () => {
    const merged = mergeMeasurements(
      [weight("2024-01-01", 80, 10)],
      [weight("2024-01-01", 82, 10)],
    );
    expect(merged[0].weightKg).toBe(82);
  });
});

describe("mergeProfile", () => {
  it("returns local when there is no remote profile", () => {
    const local = profile({ displayName: "Local", updatedAt: 5 });
    expect(mergeProfile(local, null)).toBe(local);
  });

  it("uses the newer profile and fills gaps from the older one", () => {
    const merged = mergeProfile(
      profile({
        displayName: "Local",
        heightCm: 180,
        dateOfBirth: "1996-01-01",
        updatedAt: 10,
      }),
      {
        displayName: "Remote",
        email: null,
        photoURL: null,
        units: "imperial",
        updatedAt: 20,
      },
    );
    expect(merged.displayName).toBe("Remote");
    expect(merged.heightCm).toBe(180);
    expect(merged.dateOfBirth).toBe("1996-01-01");
    expect(merged.units).toBe("imperial");
    expect(merged.updatedAt).toBe(20);
  });

  it("keeps local values when local is newer", () => {
    const merged = mergeProfile(
      profile({ displayName: "Local", updatedAt: 30 }),
      profile({ displayName: "Remote", updatedAt: 20 }),
    );
    expect(merged.displayName).toBe("Local");
    expect(merged.updatedAt).toBe(30);
  });

  it("keeps the goal from the newer profile", () => {
    const merged = mergeProfile(
      profile({ goal: "cut", updatedAt: 10 }),
      profile({ goal: "bulk", updatedAt: 20 }),
    );
    expect(merged.goal).toBe("bulk");
  });

  it("keeps the target weight from the newer profile and fills gaps", () => {
    const newerTarget = mergeProfile(
      profile({ targetWeightKg: 72, updatedAt: 10 }),
      profile({ targetWeightKg: 70, updatedAt: 20 }),
    );
    expect(newerTarget.targetWeightKg).toBe(70);

    const filled = mergeProfile(
      profile({ targetWeightKg: 72, updatedAt: 10 }),
      profile({ targetWeightKg: null, updatedAt: 20 }),
    );
    expect(filled.targetWeightKg).toBeNull();
  });

  it("falls back to the older goal when the newer profile has none", () => {
    const merged = mergeProfile(
      profile({ goal: "cut", updatedAt: 10 }),
      profile({ updatedAt: 20 }),
    );
    expect(merged.goal).toBe("cut");
    expect(merged.updatedAt).toBe(20);
  });

  it("honours an explicit clear from the newer profile", () => {
    const merged = mergeProfile(
      profile({ goal: "cut", updatedAt: 10 }),
      profile({ goal: null, updatedAt: 20 }),
    );
    expect(merged.goal).toBeNull();
  });
});

describe("mergeSnapshot", () => {
  it("merges every collection", () => {
    const merged = mergeSnapshot(
      {
        profile: profile({ displayName: "Local", updatedAt: 1 }),
        workouts: [workout("a", "Local", 1)],
        history: [history("h1", 100)],
        measurements: [weight("2024-01-01", 80)],
        lifetime: [lifetime("device-a", 3, 300, 10)],
        tombstones: [],
      },
      {
        profile: null,
        workouts: [workout("b", "Remote", 1)],
        history: [history("h2", 200)],
        measurements: [weight("2024-01-02", 79)],
        lifetime: [lifetime("device-b", 2, 200, 10)],
        tombstones: [],
      },
    );

    expect(merged.profile.displayName).toBe("Local");
    expect(merged.workouts.map((item) => item.id)).toEqual(["a", "b"]);
    expect(merged.history.map((item) => item.id)).toEqual(["h2", "h1"]);
    expect(merged.measurements).toHaveLength(2);
    expect(merged.lifetime.map((item) => item.id)).toEqual([
      "device-a",
      "device-b",
    ]);
  });
});
