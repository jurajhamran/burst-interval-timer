import { beforeEach, describe, expect, it } from "vitest";
import { useTombstoneStore } from "@/features/sync/tombstoneStore";
import { TOMBSTONE_TTL_MS, type Tombstone } from "@/features/sync/tombstones";

const NOW = Date.now();

function tombstone(
  kind: Tombstone["kind"],
  id: string,
  deletedAt: number,
): Tombstone {
  return { kind, id, deletedAt };
}

beforeEach(() => {
  useTombstoneStore.setState({ records: [] });
});

describe("useTombstoneStore", () => {
  it("keeps the newest marker for the same item", () => {
    useTombstoneStore
      .getState()
      .addTombstones([tombstone("workout", "a", NOW - 100)]);
    useTombstoneStore
      .getState()
      .addTombstones([tombstone("workout", "a", NOW - 50)]);

    expect(useTombstoneStore.getState().records).toEqual([
      tombstone("workout", "a", NOW - 50),
    ]);
  });

  it("removes markers restored from a backup", () => {
    useTombstoneStore.getState().addTombstones([
      tombstone("workout", "a", NOW - 100),
      tombstone("history", "h1", NOW - 100),
    ]);

    useTombstoneStore
      .getState()
      .removeTombstonesFor([{ kind: "workout", id: "a" }]);

    expect(useTombstoneStore.getState().records).toEqual([
      tombstone("history", "h1", NOW - 100),
    ]);
  });

  it("prunes expired markers", () => {
    useTombstoneStore.getState().addTombstones([
      tombstone("workout", "old", NOW - TOMBSTONE_TTL_MS - 1000),
      tombstone("workout", "new", NOW - 1000),
    ]);

    useTombstoneStore.getState().prune(NOW);

    expect(
      useTombstoneStore.getState().records.map((record) => record.id),
    ).toEqual(["new"]);
  });
});
