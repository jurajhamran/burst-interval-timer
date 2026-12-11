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

export interface TargetProgress {
  /** Absolute distance to the target in kg. Meaningful when `reached` is false. */
  remainingKg: number;
  reached: boolean;
  direction: "lose" | "gain" | null;
}

/**
 * Progress of the latest weight against an optional target, interpreted through
 * the goal. Cutting is reached at or below the target and bulking at or above
 * it; maintaining (or no goal) only reports the distance.
 */
export function getTargetProgress(
  latestKg: number | null | undefined,
  targetKg: number | null | undefined,
  goal: WeightGoal | null | undefined,
): TargetProgress | null {
  if (
    latestKg == null ||
    targetKg == null ||
    !Number.isFinite(latestKg) ||
    !Number.isFinite(targetKg)
  ) {
    return null;
  }

  const difference = targetKg - latestKg;
  const direction: TargetProgress["direction"] =
    goal === "cut"
      ? "lose"
      : goal === "bulk"
        ? "gain"
        : goal === "maintain"
          ? null
          : difference < 0
            ? "lose"
            : difference > 0
              ? "gain"
              : null;

  let reached: boolean;
  if (goal === "cut") {
    reached = latestKg <= targetKg + WEIGHT_DELTA_EPSILON;
  } else if (goal === "bulk") {
    reached = latestKg >= targetKg - WEIGHT_DELTA_EPSILON;
  } else {
    reached = Math.abs(difference) < WEIGHT_DELTA_EPSILON;
  }

  return { remainingKg: Math.abs(difference), reached, direction };
}
