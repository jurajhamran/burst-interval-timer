import { describe, it, expect } from "vitest";
import { diffByDate, diffById } from "@/features/sync/diff";

interface Item {
  id: string;
  value: number;
}

describe("diffById", () => {
  it("detects added, updated and removed items", () => {
    const previous: Item[] = [
      { id: "a", value: 1 },
      { id: "b", value: 2 },
    ];
    const next: Item[] = [
      { id: "b", value: 3 },
      { id: "c", value: 4 },
    ];

    expect(diffById(previous, next)).toEqual({
      added: [{ id: "c", value: 4 }],
      updated: [{ id: "b", value: 3 }],
      removed: ["a"],
    });
  });

  it("reports no changes for identical lists", () => {
    const list: Item[] = [{ id: "a", value: 1 }];
    expect(diffById(list, list)).toEqual({
      added: [],
      updated: [],
      removed: [],
    });
  });

  it("treats reordered items as unchanged", () => {
    const previous: Item[] = [
      { id: "a", value: 1 },
      { id: "b", value: 2 },
    ];
    const next: Item[] = [
      { id: "b", value: 2 },
      { id: "a", value: 1 },
    ];
    const diff = diffById(previous, next);
    expect(diff.added).toEqual([]);
    expect(diff.updated).toEqual([]);
    expect(diff.removed).toEqual([]);
  });

  it("handles empty lists", () => {
    expect(diffById([], [])).toEqual({ added: [], updated: [], removed: [] });
  });
});

describe("diffByDate", () => {
  it("keys entries by date", () => {
    const previous = [
      { date: "2024-01-01", weightKg: 80 },
      { date: "2024-01-02", weightKg: 79 },
    ];
    const next = [
      { date: "2024-01-02", weightKg: 79.5 },
      { date: "2024-01-03", weightKg: 79 },
    ];

    expect(diffByDate(previous, next)).toEqual({
      added: [{ date: "2024-01-03", weightKg: 79 }],
      updated: [{ date: "2024-01-02", weightKg: 79.5 }],
      removed: ["2024-01-01"],
    });
  });
});
