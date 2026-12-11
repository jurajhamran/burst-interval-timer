import { describe, it, expect } from "vitest";
import {
  getRangeDelta,
  getVolume,
  getWorkoutBreakdown,
} from "@/features/history/charts";
import type { HistoryEntry } from "@/features/history/types/types";

let nextId = 0;

function entry(
  completedAt: number,
  durationSeconds = 10,
  workoutName = "Test",
): HistoryEntry {
  nextId += 1;
  return {
    id: `e-${nextId}`,
    workoutId: "w1",
    workoutName,
    completedAt,
    durationSeconds,
    rounds: 2,
  };
}

const now = new Date(2026, 10, 10, 12).getTime();

describe("getVolume", () => {
  it("returns one zero-filled bucket per day, oldest first", () => {
    const { points, granularity } = getVolume([], 7, now);

    expect(granularity).toBe("day");
    expect(points).toHaveLength(7);
    expect(points.every((day) => day.seconds === 0)).toBe(true);
    expect(points[6].key).toBe("2026-10-10");
    expect(points[0].key).toBe("2026-10-4");
  });

  it("sums sessions and seconds into the matching day", () => {
    const { points } = getVolume(
      [
        entry(new Date(2026, 10, 10, 8).getTime(), 60),
        entry(new Date(2026, 10, 10, 18).getTime(), 40),
        entry(new Date(2026, 10, 9, 8).getTime(), 30),
      ],
      7,
      now,
    );

    expect(points[6].seconds).toBe(100);
    expect(points[6].sessions).toBe(2);
    expect(points[5].seconds).toBe(30);
    expect(points[5].sessions).toBe(1);
    expect(points[4].sessions).toBe(0);
  });

  it("ignores entries outside the window", () => {
    const eightDaysAgo = new Date(2026, 10, 3, 12).getTime();
    const { points } = getVolume([entry(eightDaysAgo, 500)], 7, now);

    expect(points.reduce((sum, day) => sum + day.seconds, 0)).toBe(0);
  });

  it("keeps daily buckets for two weeks and switches to weekly at 30 days", () => {
    const twoWeeks = getVolume([entry(now, 60)], 14, now);
    const month = getVolume([entry(now, 60)], 30, now);

    expect(twoWeeks.granularity).toBe("day");
    expect(twoWeeks.points).toHaveLength(14);
    expect(twoWeeks.points[13].seconds).toBe(60);

    expect(month.granularity).toBe("week");
    expect(month.points).toHaveLength(5);
    expect(month.points[4].seconds).toBe(60);
  });

  it("uses weekly buckets for a quarter and monthly buckets for a year", () => {
    const quarter = getVolume([], 90, now);
    const year = getVolume([], 365, now);

    expect(quarter.granularity).toBe("week");
    expect(quarter.points).toHaveLength(13);
    expect(quarter.rangeLabel).toBe("last 3 months");
    expect(quarter.comparisonLabel).toBe("previous 3 months");

    expect(year.granularity).toBe("month");
    expect(year.points).toHaveLength(12);
    expect(year.rangeLabel).toBe("last 12 months");
    expect(year.points[11].key).toBe("2026-10-1");
  });

  it("sums sessions into the matching calendar month", () => {
    const { points } = getVolume(
      [
        entry(new Date(2026, 10, 10, 8).getTime(), 60),
        entry(new Date(2026, 10, 1, 8).getTime(), 40),
        entry(new Date(2026, 0, 15, 8).getTime(), 30),
      ],
      365,
      now,
    );

    expect(points[11].seconds).toBe(100);
    expect(points[11].sessions).toBe(2);
    expect(points[1].seconds).toBe(30);
    expect(points[1].sessions).toBe(1);
  });

  it("ignores monthly entries outside the last twelve months", () => {
    const tooOld = new Date(2024, 0, 15, 8).getTime();
    const nextMonth = new Date(2026, 11, 2, 8).getTime();
    const { points } = getVolume(
      [entry(tooOld, 500), entry(nextMonth, 700)],
      365,
      now,
    );

    expect(points.reduce((sum, point) => sum + point.seconds, 0)).toBe(0);
  });

  it("exposes short and full labels", () => {
    const week = getVolume([], 30, now).points[0];
    const month = getVolume([], 365, now).points[11];

    expect(week.label).toContain("12");
    expect(week.fullLabel.startsWith("Week of ")).toBe(true);
    expect(month.label).toBe(
      new Intl.DateTimeFormat(undefined, { month: "short" }).format(
        new Date(2026, 10, 1),
      ),
    );
    expect(month.fullLabel).toContain("2026");
  });

  it("uses weekday ticks for a one week window", () => {
    const { points } = getVolume([], 7, now);

    expect(points[6].label).toBe(
      new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(
        new Date(2026, 10, 10),
      ),
    );
  });
});

describe("getWorkoutBreakdown", () => {
  it("orders buckets by total time, biggest first", () => {
    const slices = getWorkoutBreakdown([
      entry(now, 30, "Short"),
      entry(now, 300, "Long"),
      entry(now, 100, "Medium"),
    ]);

    expect(slices.map((slice) => slice.name)).toEqual([
      "Long",
      "Medium",
      "Short",
    ]);
    expect(slices[0].seconds).toBe(300);
    expect(slices[0].sessions).toBe(1);
  });

  it("folds the remainder into Other once past the limit", () => {
    const names = ["A", "B", "C", "D", "E", "F", "G"];
    const slices = getWorkoutBreakdown(
      names.map((name, index) => entry(now, 700 - index * 100, name)),
      5,
    );

    expect(slices).toHaveLength(5);
    expect(slices.slice(0, 4).map((slice) => slice.name)).toEqual([
      "A",
      "B",
      "C",
      "D",
    ]);
    expect(slices[4]).toMatchObject({ name: "Other", seconds: 600, sessions: 3 });
  });

  it("omits Other when everything fits", () => {
    const slices = getWorkoutBreakdown([
      entry(now, 60, "A"),
      entry(now, 30, "B"),
    ]);

    expect(slices.map((slice) => slice.name)).toEqual(["A", "B"]);
  });

  it("breaks ties by session count", () => {
    const slices = getWorkoutBreakdown([
      entry(now, 100, "Rare"),
      entry(now, 50, "Often"),
      entry(now, 50, "Often"),
    ]);

    expect(slices.map((slice) => slice.name)).toEqual(["Often", "Rare"]);
  });

  it("merges entries that share a workout name", () => {
    const slices = getWorkoutBreakdown([
      entry(now, 60, "Core"),
      entry(now, 40, "Core"),
    ]);

    expect(slices).toEqual([{ name: "Core", seconds: 100, sessions: 2 }]);
  });
});

describe("getRangeDelta", () => {
  it("splits the last 14 days into two weeks", () => {
    const delta = getRangeDelta(
      [
        entry(new Date(2026, 10, 10, 8).getTime(), 60),
        entry(new Date(2026, 10, 4, 0, 0, 0, 0).getTime(), 40),
        entry(new Date(2026, 10, 3, 23, 59).getTime(), 30),
      ],
      7,
      now,
    );

    expect(delta.currentSeconds).toBe(100);
    expect(delta.previousSeconds).toBe(30);
    expect(delta.deltaSeconds).toBe(70);
  });

  it("counts an entry on the boundary as previous period", () => {
    const delta = getRangeDelta(
      [entry(new Date(2026, 9, 28, 0, 0, 0, 0).getTime(), 25)],
      7,
      now,
    );

    expect(delta.previousSeconds).toBe(25);
    expect(delta.currentSeconds).toBe(0);
  });

  it("ignores anything older than the two periods", () => {
    const delta = getRangeDelta(
      [entry(new Date(2026, 9, 27, 23, 59).getTime(), 99)],
      7,
      now,
    );

    expect(delta.currentSeconds).toBe(0);
    expect(delta.previousSeconds).toBe(0);
    expect(delta.deltaSeconds).toBe(0);
  });

  it("uses equal length windows for a 30 day range", () => {
    const delta = getRangeDelta(
      [
        entry(new Date(2026, 10, 9, 9).getTime(), 50),
        entry(new Date(2026, 8, 20, 9).getTime(), 20),
        entry(new Date(2026, 7, 1, 9).getTime(), 999),
      ],
      30,
      now,
    );

    expect(delta.currentSeconds).toBe(50);
    expect(delta.previousSeconds).toBe(20);
    expect(delta.deltaSeconds).toBe(30);
  });

  it("uses equal length windows for a 365 day range", () => {
    const delta = getRangeDelta(
      [
        entry(new Date(2026, 10, 9, 9).getTime(), 50),
        entry(new Date(2025, 10, 10, 9).getTime(), 20),
        entry(new Date(2024, 10, 10, 9).getTime(), 999),
      ],
      365,
      now,
    );

    expect(delta.currentSeconds).toBe(50);
    expect(delta.previousSeconds).toBe(20);
    expect(delta.deltaSeconds).toBe(30);
  });
});
