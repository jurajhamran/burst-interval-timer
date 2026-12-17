import { describe, it, expect } from "vitest";
import {
  buildBackup,
  parseBackup,
  planImport,
  backupFileName,
  BACKUP_VERSION,
} from "@/features/backup/backup";
import { makeWorkout } from "../factories";
import type { HistoryEntry } from "@/features/history/types/types";
import type {
  UserProfile,
  WeightEntry,
} from "@/features/profile/types/types";
import type { LifetimeRecord } from "@/features/lifetime/types/types";
import type { BackupSettings } from "@/features/backup/types/schemas";

function entry(id: string, completedAt = 1000): HistoryEntry {
  return {
    id,
    workoutId: "w1",
    workoutName: "Test",
    completedAt,
    durationSeconds: 10,
    rounds: 2,
  };
}

function makeProfile(overrides?: Partial<UserProfile>): UserProfile {
  return {
    displayName: "Ana",
    email: "ana@example.com",
    photoURL: null,
    heightCm: 170,
    gender: "female",
    dateOfBirth: "1990-01-01",
    targetWeightKg: 65,
    goal: "cut",
    units: "metric",
    updatedAt: 100,
    ...overrides,
  };
}

function makeMeasurement(
  date: string,
  weightKg = 70,
  updatedAt = 100,
): WeightEntry {
  return { date, weightKg, updatedAt };
}

function makeLifetime(
  id: string,
  sessions: number,
  seconds: number,
  updatedAt = 100,
): LifetimeRecord {
  return { id, sessions, seconds, updatedAt };
}

const settings: BackupSettings = {
  soundEnabled: true,
  countdownSoundEnabled: false,
  volume: 0.5,
  vibrationEnabled: true,
  confettiEnabled: false,
};

describe("backup", () => {
  it("round trips build -> parse", () => {
    const workouts = [makeWorkout()];
    const history = [entry("h1")];
    const backup = buildBackup(
      {
        workouts,
        history,
        profile: makeProfile(),
        measurements: [makeMeasurement("2026-01-01")],
        lifetime: [makeLifetime("device-1", 4, 1200)],
        settings,
      },
      new Date("2026-01-02T03:04:05Z"),
    );
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.workouts).toHaveLength(1);
      expect(parsed.history).toHaveLength(1);
      expect(parsed.profile).toEqual(makeProfile());
      expect(parsed.measurements).toEqual([makeMeasurement("2026-01-01")]);
      expect(parsed.lifetime).toEqual([makeLifetime("device-1", 4, 1200)]);
      expect(parsed.settings).toEqual(settings);
      expect(parsed.skipped).toBe(0);
    }
  });

  it("writes the current backup version", () => {
    const backup = buildBackup({ workouts: [], history: [] });
    expect(backup.version).toBe(2);
    expect(BACKUP_VERSION).toBe(2);
  });

  it("accepts version 1 files without the optional sections", () => {
    const parsed = parseBackup(
      JSON.stringify({ app: "tabata-timer", version: 1, workouts: [], history: [] }),
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.profile).toBeNull();
      expect(parsed.measurements).toEqual([]);
      expect(parsed.lifetime).toEqual([]);
      expect(parsed.settings).toBeNull();
      expect(parsed.skipped).toBe(0);
    }
  });

  it("invalid JSON", () => {
    const parsed = parseBackup("{not json");
    expect(parsed.ok).toBe(false);
  });

  it("non-object parsed JSON returns error", () => {
    const parsed = parseBackup("123");
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("Invalid backup file");
  });

  it("wrong app", () => {
    const parsed = parseBackup(JSON.stringify({ app: "other", version: 1, workouts: [], history: [] }));
    expect(parsed.ok).toBe(false);
  });

  it("missing version returns error", () => {
    const parsed = parseBackup(JSON.stringify({ app: "tabata-timer", version: "1", workouts: [], history: [] }));
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("Missing version");
  });

  it("missing workouts or history arrays returns error", () => {
    const parsed = parseBackup(JSON.stringify({ app: "tabata-timer", version: 1, workouts: "not-array", history: [] }));
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("Missing workouts or history arrays");
  });

  it("newer version rejected", () => {
    const parsed = parseBackup(
      JSON.stringify({ app: "tabata-timer", version: BACKUP_VERSION + 1, workouts: [], history: [] }),
    );
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toContain("newer version");
  });

  it("invalid workouts dropped and counted", () => {
    const parsed = parseBackup(
      JSON.stringify({
        app: "tabata-timer",
        version: 1,
        workouts: [makeWorkout(), { bad: true }],
        history: [],
      }),
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.workouts).toHaveLength(1);
      expect(parsed.skipped).toBe(1);
    }
  });

  it("invalid history entry dropped and counted", () => {
    const parsed = parseBackup(
      JSON.stringify({
        app: "tabata-timer",
        version: 1,
        workouts: [],
        history: [entry("h1"), { bad: true }],
      }),
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.history).toHaveLength(1);
      expect(parsed.skipped).toBe(1);
    }
  });

  it("invalid optional sections are dropped and counted", () => {
    const parsed = parseBackup(
      JSON.stringify({
        app: "tabata-timer",
        version: 2,
        workouts: [],
        history: [],
        profile: { units: "stone" },
        measurements: [{ date: "not-a-date", weightKg: 70 }],
        lifetime: [{ id: "", sessions: -1, seconds: 0 }],
        settings: { volume: 4 },
      }),
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.profile).toBeNull();
      expect(parsed.measurements).toEqual([]);
      expect(parsed.lifetime).toEqual([]);
      expect(parsed.settings).toBeNull();
      expect(parsed.skipped).toBe(4);
    }
  });

  it("non-array optional sections are counted as skipped", () => {
    const parsed = parseBackup(
      JSON.stringify({
        app: "tabata-timer",
        version: 2,
        workouts: [],
        history: [],
        measurements: "nope",
        lifetime: {},
      }),
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.skipped).toBe(2);
  });

  it("old-format workout missing fields gets defaults", () => {
    const old = {
      id: "old",
      name: "Old",
      rounds: 3,
      items: [{ id: "a", type: "work", label: "Work", duration: 20 }],
    };
    const parsed = parseBackup(
      JSON.stringify({ app: "tabata-timer", version: 1, workouts: [old], history: [] }),
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.workouts[0].prepare).toBeDefined();
      expect(parsed.workouts[0].roundRest).toBeDefined();
      expect(typeof parsed.workouts[0].skipLastRest).toBe("boolean");
    }
  });

  it("planImport skips identical, copies conflicting, adds new, dedupes history", () => {
    const w1 = makeWorkout({ id: "w1" });
    const w1conflict = makeWorkout({ id: "w1", name: "Changed" });
    const w2 = makeWorkout({ id: "w2", name: "Second" });

    const existing = { workouts: [w1], history: [entry("h1")] };
    const incoming = { workouts: [w1, w1conflict, w2], history: [entry("h1"), entry("h2")] };

    const plan = planImport(existing, incoming);
    expect(plan.workoutsToAdd).toHaveLength(2); // conflict copy + new
    expect(plan.workoutsToAdd.some((w) => w.name === "Changed (imported)")).toBe(true);
    expect(plan.entriesToAdd).toHaveLength(1);
    expect(plan.entriesToAdd[0].id).toBe("h2");
  });

  it("planImport adds new measurements and replaces older ones", () => {
    const plan = planImport(
      {
        workouts: [],
        history: [],
        measurements: [
          makeMeasurement("2026-01-01", 70, 100),
          makeMeasurement("2026-01-02", 70, 100),
        ],
      },
      {
        workouts: [],
        history: [],
        measurements: [
          makeMeasurement("2026-01-01", 72, 200),
          makeMeasurement("2026-01-02", 71, 50),
          makeMeasurement("2026-01-03", 69, 100),
        ],
      },
    );

    expect(plan.measurementsToApply).toEqual([
      makeMeasurement("2026-01-01", 72, 200),
      makeMeasurement("2026-01-03", 69, 100),
    ]);
    expect(plan.duplicates).toBe(1);
  });

  it("planImport merges lifetime counters by the highest value", () => {
    const plan = planImport(
      {
        workouts: [],
        history: [],
        lifetime: [makeLifetime("device-1", 5, 1500, 100)],
      },
      {
        workouts: [],
        history: [],
        lifetime: [
          makeLifetime("device-1", 4, 1800, 200),
          makeLifetime("device-2", 2, 600, 100),
        ],
      },
    );

    expect(plan.lifetimeToApply).toEqual([
      makeLifetime("device-1", 5, 1800, 200),
      makeLifetime("device-2", 2, 600, 100),
    ]);
  });

  it("planImport only applies a newer profile", () => {
    const older = planImport(
      { workouts: [], history: [], profile: makeProfile({ updatedAt: 300 }) },
      { workouts: [], history: [], profile: makeProfile({ updatedAt: 200 }) },
    );
    expect(older.profileToApply).toBeNull();

    const newer = planImport(
      { workouts: [], history: [], profile: makeProfile({ updatedAt: 300 }) },
      { workouts: [], history: [], profile: makeProfile({ updatedAt: 400 }) },
    );
    expect(newer.profileToApply).toEqual(makeProfile({ updatedAt: 400 }));
  });

  it("planImport passes settings through, including v1 backups", () => {
    const withSettings = planImport(
      { workouts: [], history: [] },
      { workouts: [], history: [], settings },
    );
    expect(withSettings.settingsToApply).toEqual(settings);

    const v1 = planImport(
      { workouts: [], history: [] },
      { workouts: [], history: [], settings: null },
    );
    expect(v1.settingsToApply).toBeNull();
  });

  it("skips imported workouts that break the limits", () => {
    const parsed = parseBackup(
      JSON.stringify({
        app: "tabata-timer",
        version: 1,
        workouts: [
          { ...makeWorkout(), name: "x".repeat(51) },
          { ...makeWorkout(), id: "w2" },
        ],
        history: [],
      }),
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.workouts).toHaveLength(1);
      expect(parsed.skipped).toBe(1);
    }
  });

  it("keeps renamed import copies within the name limit", () => {
    const long = makeWorkout({ id: "w1", name: "x".repeat(50) });
    const plan = planImport(
      { workouts: [makeWorkout({ id: "w1", name: "Different" })], history: [] },
      { workouts: [long], history: [] },
    );
    expect(plan.workoutsToAdd[0].name.length).toBeLessThanOrEqual(50);
    expect(plan.workoutsToAdd[0].name.endsWith(" (imported)")).toBe(true);
  });

  it("backupFileName format", () => {
    const name = backupFileName(new Date(2026, 0, 5));
    expect(name).toBe("tabata-backup-2026-01-05.json");
  });
});
