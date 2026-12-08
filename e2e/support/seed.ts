import type { Page } from "@playwright/test";
import type { Workout } from "../../src/features/workouts/types/types";
import type { HistoryEntry } from "../../src/features/history/types/types";
import type { WeightEntry } from "../../src/features/profile/types/types";

/** Seeds persisted weight measurements before the app loads. */
export async function seedMeasurements(
  page: Page,
  entries: WeightEntry[],
): Promise<void> {
  await page.addInitScript((list) => {
    const raw = localStorage.getItem("tabata-profile");
    let state: Record<string, unknown> = {};
    let version = 1;

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as {
          state?: Record<string, unknown>;
          version?: number;
        } | null;
        if (parsed) {
          state = parsed.state ?? {};
          version = parsed.version ?? 1;
        }
      } catch {
        // Ignore a corrupt seed and start from a clean state.
      }
    }

    localStorage.setItem(
      "tabata-profile",
      JSON.stringify({
        state: { ...state, measurements: list },
        version,
      }),
    );
  }, entries);
}

/** Seeds persisted workouts before the app loads. */
export async function seedWorkouts(
  page: Page,
  workouts: Workout[],
): Promise<void> {
  await page.addInitScript((list) => {
    localStorage.setItem(
      "tabata-workouts",
      JSON.stringify({ state: { workouts: list }, version: 5 }),
    );
  }, workouts);
}

/** Seeds persisted history before the app loads. */
export async function seedHistory(
  page: Page,
  entries: HistoryEntry[],
): Promise<void> {
  await page.addInitScript((list) => {
    localStorage.setItem(
      "tabata-history",
      JSON.stringify({ state: { entries: list }, version: 1 }),
    );
  }, entries);
}
