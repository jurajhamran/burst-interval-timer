import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  mergeTombstones,
  normalizeTombstone,
  pruneTombstones,
  tombstoneKey,
  type Tombstone,
  type TombstoneKey,
} from "./tombstones";

interface TombstoneState {
  records: Tombstone[];
  addTombstones: (records: Tombstone[]) => void;
  applyTombstones: (records: Tombstone[]) => void;
  removeTombstonesFor: (keys: TombstoneKey[]) => void;
  prune: (now?: number) => void;
}

export const useTombstoneStore = create<TombstoneState>()(
  persist(
    (set) => ({
      records: [],
      addTombstones: (records) =>
        set((state) => ({ records: mergeTombstones(state.records, records) })),
      applyTombstones: (records) =>
        set((state) => ({ records: mergeTombstones(state.records, records) })),
      removeTombstonesFor: (keys) =>
        set((state) => {
          const remove = new Set(keys.map((key) => tombstoneKey(key)));
          return {
            records: state.records.filter(
              (record) => !remove.has(tombstoneKey(record)),
            ),
          };
        }),
      prune: (now) =>
        set((state) => ({ records: pruneTombstones(state.records, now) })),
    }),
    {
      name: "tabata-tombstones",
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = persistedState as { records?: unknown } | undefined;
        const records = Array.isArray(state?.records)
          ? state.records
              .map(normalizeTombstone)
              .filter((record): record is Tombstone => record !== null)
          : [];
        return { records } as TombstoneState;
      },
    },
  ),
);
