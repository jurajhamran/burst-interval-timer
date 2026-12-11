import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useHistoryStore } from "@/features/history/store";
import { LEGACY_LIFETIME_ID, mergeLifetimeRecords } from "./stats";
import {
  LifetimeRecordSchema,
  type LifetimeRecord,
} from "./types/types";

export function normalizeLifetimeRecord(raw: unknown): LifetimeRecord | null {
  const result = LifetimeRecordSchema.safeParse(raw);
  return result.success ? result.data : null;
}

function newDeviceId(): string {
  return crypto.randomUUID();
}

/**
 * First run with the counters enabled: existing history becomes the starting
 * contribution, so the app does not show "0 lifetime sessions" to someone with
 * a full history. The persisted store replaces this afterwards. The shared
 * legacy id keeps a device that already synced the same history from counting
 * it twice.
 */
export function seedFromHistory(): LifetimeRecord[] {
  const entries = useHistoryStore.getState().entries;
  if (entries.length === 0) return [];
  return [
    {
      id: LEGACY_LIFETIME_ID,
      sessions: entries.length,
      seconds: entries.reduce((sum, entry) => sum + entry.durationSeconds, 0),
      updatedAt: Date.now(),
    },
  ];
}

interface LifetimeState {
  deviceId: string;
  devices: LifetimeRecord[];
  recordSession: (durationSeconds: number, now?: number) => void;
  applyDevices: (devices: LifetimeRecord[]) => void;
}

const initialDeviceId = newDeviceId();

export const useLifetimeStore = create<LifetimeState>()(
  persist(
    (set) => ({
      deviceId: initialDeviceId,
      devices: seedFromHistory(),
      recordSession: (durationSeconds, now = Date.now()) =>
        set((state) => {
          const existing = state.devices.find(
            (device) => device.id === state.deviceId,
          );
          const record: LifetimeRecord = {
            id: state.deviceId,
            sessions: (existing?.sessions ?? 0) + 1,
            seconds:
              (existing?.seconds ?? 0) +
              Math.max(0, Math.round(durationSeconds)),
            updatedAt: now,
          };
          return {
            devices: existing
              ? state.devices.map((device) =>
                  device.id === record.id ? record : device,
                )
              : [...state.devices, record],
          };
        }),
      applyDevices: (devices) =>
        set((state) => ({
          devices: mergeLifetimeRecords(state.devices, devices),
        })),
    }),
    {
      name: "tabata-lifetime",
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = persistedState as
          | { deviceId?: unknown; devices?: unknown }
          | undefined;
        const deviceId =
          typeof state?.deviceId === "string" && state.deviceId !== ""
            ? state.deviceId
            : initialDeviceId;
        const devices = Array.isArray(state?.devices)
          ? state.devices
              .map(normalizeLifetimeRecord)
              .filter((record): record is LifetimeRecord => record !== null)
          : seedFromHistory();
        return { deviceId, devices } as LifetimeState;
      },
    },
  ),
);
