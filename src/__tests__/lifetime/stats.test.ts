import { describe, expect, it } from "vitest";
import type { LifetimeRecord } from "@/features/lifetime/types/types";
import {
  LEGACY_LIFETIME_ID,
  lifetimeTotals,
  mergeLifetimeRecords,
} from "@/features/lifetime/stats";

function record(
  id: string,
  sessions: number,
  seconds: number,
  updatedAt = 0,
): LifetimeRecord {
  return { id, sessions, seconds, updatedAt };
}

describe("lifetimeTotals", () => {
  it("sums sessions and seconds across devices", () => {
    expect(
      lifetimeTotals([
        record("a", 3, 300),
        record("b", 2, 200),
      ]),
    ).toEqual({ sessions: 5, seconds: 500 });
  });

  it("returns zeros without records", () => {
    expect(lifetimeTotals([])).toEqual({ sessions: 0, seconds: 0 });
  });
});

describe("mergeLifetimeRecords", () => {
  it("unions records from both sides", () => {
    const merged = mergeLifetimeRecords(
      [record("a", 1, 100, 10)],
      [record("b", 2, 200, 10)],
    );
    expect(merged.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("keeps the highest counters for the same device", () => {
    const merged = mergeLifetimeRecords(
      [record("a", 4, 400, 20)],
      [record("a", 5, 450, 10)],
    );
    expect(merged).toEqual([record("a", 5, 450, 20)]);
  });

  it("does not double-count history migrated on multiple devices", () => {
    const merged = mergeLifetimeRecords(
      [record(LEGACY_LIFETIME_ID, 10, 1000, 20)],
      [record(LEGACY_LIFETIME_ID, 8, 900, 10)],
    );
    expect(merged).toEqual([record(LEGACY_LIFETIME_ID, 10, 1000, 20)]);
  });

  it("never lowers a counter when merging an older record", () => {
    const merged = mergeLifetimeRecords(
      [record("a", 10, 1000, 30)],
      [record("a", 7, 700, 5)],
    );
    expect(merged[0]).toEqual(record("a", 10, 1000, 30));
  });
});
