import { create } from "zustand";

export type SyncStatus =
  | "idle"
  | "syncing"
  | "synced"
  | "offline"
  | "error"
  | "unavailable";

interface SyncState {
  status: SyncStatus;
  lastSyncedAt: number | null;
  error: string | null;
  setStatus: (
    status: SyncStatus,
    lastSyncedAt?: number | null,
    error?: string | null,
  ) => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  status: "idle",
  lastSyncedAt: null,
  error: null,
  setStatus: (status, lastSyncedAt = null, error = null) =>
    set({ status, lastSyncedAt, error }),
}));
