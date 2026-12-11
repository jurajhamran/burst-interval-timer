import { beforeEach, describe, expect, it } from "vitest";
import { useHistoryStore } from "@/features/history/store";
import { useLifetimeStore, seedFromHistory } from "@/features/lifetime/store";
import { LEGACY_LIFETIME_ID } from "@/features/lifetime/stats";

function entry(id: string, durationSeconds: number) {
  return {
    id,
    workoutId: "w1",
    workoutName: "Tabata",
    completedAt: Number(id),
    durationSeconds,
    rounds: 8,
  };
}

beforeEach(() => {
  useHistoryStore.setState({ entries: [] });
  useLifetimeStore.setState({ deviceId: "device-1", devices: [] });
});

describe("useLifetimeStore", () => {
  it("records the first session on this device", () => {
    useLifetimeStore.getState().recordSession(240, 1000);

    expect(useLifetimeStore.getState().devices).toEqual([
      { id: "device-1", sessions: 1, seconds: 240, updatedAt: 1000 },
    ]);
  });

  it("adds each session to the local counter", () => {
    useLifetimeStore.getState().recordSession(240, 1000);
    useLifetimeStore.getState().recordSession(60, 2000);

    expect(useLifetimeStore.getState().devices).toEqual([
      { id: "device-1", sessions: 2, seconds: 300, updatedAt: 2000 },
    ]);
  });

  it("rounds durations and clamps negative values", () => {
    useLifetimeStore.getState().recordSession(-5, 1000);
    useLifetimeStore.getState().recordSession(59.6, 2000);

    expect(useLifetimeStore.getState().devices[0]).toMatchObject({
      sessions: 2,
      seconds: 60,
    });
  });

  it("merges synced devices without resetting local counters", () => {
    useLifetimeStore.getState().recordSession(240, 1000);
    useLifetimeStore
      .getState()
      .applyDevices([
        { id: "device-2", sessions: 3, seconds: 720, updatedAt: 900 },
      ]);

    expect(useLifetimeStore.getState().devices.map((item) => item.id)).toEqual(
      ["device-1", "device-2"],
    );
    expect(useLifetimeStore.getState().devices[0].sessions).toBe(1);
  });

  it("keeps a larger synced value for the same device", () => {
    useLifetimeStore.getState().recordSession(240, 1000);
    useLifetimeStore
      .getState()
      .applyDevices([
        { id: "device-1", sessions: 5, seconds: 1200, updatedAt: 900 },
      ]);

    expect(useLifetimeStore.getState().devices[0]).toEqual({
      id: "device-1",
      sessions: 5,
      seconds: 1200,
      updatedAt: 1000,
    });
  });
});

describe("seedFromHistory", () => {
  it("returns nothing without history", () => {
    expect(seedFromHistory()).toEqual([]);
  });

  it("turns existing history into one shared starting record", () => {
    useHistoryStore.setState({ entries: [entry("1", 240), entry("2", 60)] });

    const seeded = seedFromHistory();

    expect(seeded).toHaveLength(1);
    expect(seeded[0]).toMatchObject({
      id: LEGACY_LIFETIME_ID,
      sessions: 2,
      seconds: 300,
    });
  });
});
