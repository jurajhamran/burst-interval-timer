import type { WeightGoal } from "./types/types";

export type WeightDeltaTone = "positive" | "negative" | "neutral";

export interface WeightGoalOption {
  value: WeightGoal;
  label: string;
  hint: string;
}

export const WEIGHT_GOAL_OPTIONS: WeightGoalOption[] = [
  {
    value: "cut",
    label: "Cutting",
    hint: "Losing weight counts as progress",
  },
  {
    value: "maintain",
    label: "Maintaining",
    hint: "Staying steady counts as progress",
  },
  {
    value: "bulk",
    label: "Bulking",
    hint: "Gaining weight counts as progress",
  },
];

export const WEIGHT_GOAL_LABELS: Record<WeightGoal, string> = {
  cut: "Cutting",
  maintain: "Maintaining",
  bulk: "Bulking",
};

/** Deltas below this are treated as no change (floating-point noise). */
export const WEIGHT_DELTA_EPSILON = 0.05;

/**
 * Maps a weight change to progress against the user's goal, independent of
 * units (only the sign matters). Maintaining and an unset goal stay neutral.
 */
export function weightDeltaTone(
  goal: WeightGoal | null | undefined,
  deltaKg: number,
): WeightDeltaTone {
  if (
    !goal ||
    !Number.isFinite(deltaKg) ||
    Math.abs(deltaKg) < WEIGHT_DELTA_EPSILON
  ) {
    return "neutral";
  }

  if (goal === "maintain") return "neutral";

  const gained = deltaKg > 0;

  if (goal === "bulk") return gained ? "positive" : "negative";
  return gained ? "negative" : "positive";
}

/** Short visible/screen-reader label for a non-neutral delta tone. */
export function weightDeltaProgressLabel(
  tone: WeightDeltaTone,
): string | null {
  if (tone === "positive") return "on track";
  if (tone === "negative") return "off track";
  return null;
}

export function weightGoalLabel(
  goal: WeightGoal | null | undefined,
): string | null {
  return goal ? WEIGHT_GOAL_LABELS[goal] : null;
}
