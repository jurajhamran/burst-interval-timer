import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser } from "./types/types";
import {
  DEFAULT_PROFILE,
  UserProfileSchema,
  WeightEntrySchema,
  type UserProfile,
  type WeightEntry,
} from "./types/types";
import { sortMeasurements, upsertMeasurement } from "./measurements";

interface ProfileState {
  profile: UserProfile;
  measurements: WeightEntry[];
  updateProfile: (
    patch: Partial<Omit<UserProfile, "updatedAt">>,
    now?: number,
  ) => void;
  applyProfile: (profile: UserProfile) => void;
  applyAuthUser: (user: AuthUser | null) => void;
  addMeasurement: (weightKg: number, date: string, now?: number) => void;
  applyMeasurement: (entry: WeightEntry) => void;
  applyMeasurements: (entries: WeightEntry[]) => void;
  deleteMeasurement: (date: string) => void;
}

interface PersistedProfileState {
  profile?: unknown;
  measurements?: unknown;
}

function normalizeProfile(raw: unknown): UserProfile {
  const result = UserProfileSchema.safeParse(raw);
  return result.success ? result.data : DEFAULT_PROFILE;
}

function normalizeMeasurements(raw: unknown): WeightEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: WeightEntry[] = [];
  for (const item of raw) {
    const result = WeightEntrySchema.safeParse(item);
    if (result.success) entries.push(result.data);
  }
  return sortMeasurements(entries);
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: DEFAULT_PROFILE,
      measurements: [],
      updateProfile: (patch, now = Date.now()) =>
        set((state) => ({
          profile: {
            ...state.profile,
            ...patch,
            updatedAt: now,
          },
        })),
      applyProfile: (profile) =>
        set({ profile: UserProfileSchema.parse(profile) }),
      applyAuthUser: (user) =>
        set((state) => ({
          profile: {
            ...state.profile,
            displayName: user?.displayName ?? null,
            email: user?.email ?? null,
            photoURL: user?.photoURL ?? null,
          },
        })),
      addMeasurement: (weightKg, date, now = Date.now()) =>
        set((state) => ({
          measurements: upsertMeasurement(
            state.measurements,
            WeightEntrySchema.parse({ date, weightKg, updatedAt: now }),
          ),
        })),
      applyMeasurement: (entry) =>
        set((state) => ({
          measurements: upsertMeasurement(
            state.measurements,
            WeightEntrySchema.parse(entry),
          ),
        })),
      applyMeasurements: (entries) =>
        set({
          measurements: sortMeasurements(
            entries.map((entry) => WeightEntrySchema.parse(entry)),
          ),
        }),
      deleteMeasurement: (date) =>
        set((state) => ({
          measurements: state.measurements.filter(
            (entry) => entry.date !== date,
          ),
        })),
    }),
    {
      name: "tabata-profile",
      version: 2,
      migrate: (persistedState: unknown) => {
        const state = persistedState as PersistedProfileState | undefined;
        return {
          ...state,
          profile: normalizeProfile(state?.profile),
          measurements: normalizeMeasurements(state?.measurements),
        } as ProfileState;
      },
    },
  ),
);
