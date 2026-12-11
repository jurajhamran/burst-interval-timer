import { describe, it, expect } from "vitest";
import {
  WEIGHT_GOAL_LABELS,
  getTargetProgress,
  weightDeltaProgressLabel,
  weightDeltaTone,
  weightGoalLabel,
} from "@/features/profile/goal";

describe("weightDeltaTone", () => {
  it("treats loss as progress when cutting", () => {
    expect(weightDeltaTone("cut", -0.4)).toBe("positive");
    expect(weightDeltaTone("cut", 0.4)).toBe("negative");
  });

  it("treats gain as progress when bulking", () => {
    expect(weightDeltaTone("bulk", 0.4)).toBe("positive");
    expect(weightDeltaTone("bulk", -0.4)).toBe("negative");
  });

  it("stays neutral when maintaining", () => {
    expect(weightDeltaTone("maintain", -0.4)).toBe("neutral");
    expect(weightDeltaTone("maintain", 0.4)).toBe("neutral");
  });

  it("stays neutral without a goal", () => {
    expect(weightDeltaTone(null, -0.4)).toBe("neutral");
    expect(weightDeltaTone(undefined, 0.4)).toBe("neutral");
  });

  it("treats tiny or invalid deltas as no change", () => {
    expect(weightDeltaTone("cut", 0)).toBe("neutral");
    expect(weightDeltaTone("bulk", 0.04)).toBe("neutral");
    expect(weightDeltaTone("cut", Number.NaN)).toBe("neutral");
  });
});

describe("goal labels", () => {
  it("maps goals to display labels", () => {
    expect(WEIGHT_GOAL_LABELS).toEqual({
      cut: "Cutting",
      maintain: "Maintaining",
      bulk: "Bulking",
    });
    expect(weightGoalLabel("cut")).toBe("Cutting");
    expect(weightGoalLabel("maintain")).toBe("Maintaining");
    expect(weightGoalLabel("bulk")).toBe("Bulking");
    expect(weightGoalLabel(null)).toBeNull();
    expect(weightGoalLabel(undefined)).toBeNull();
  });

  it("only labels non-neutral progress", () => {
    expect(weightDeltaProgressLabel("positive")).toBe("on track");
    expect(weightDeltaProgressLabel("negative")).toBe("off track");
    expect(weightDeltaProgressLabel("neutral")).toBeNull();
  });
});

describe("getTargetProgress", () => {
  it("reports the remaining distance when cutting", () => {
    expect(getTargetProgress(80, 75, "cut")).toEqual({
      remainingKg: 5,
      reached: false,
      direction: "lose",
    });
  });

  it("reports the remaining distance when bulking", () => {
    expect(getTargetProgress(70, 75, "bulk")).toEqual({
      remainingKg: 5,
      reached: false,
      direction: "gain",
    });
  });

  it("marks the target reached at or past the goal in the right direction", () => {
    expect(getTargetProgress(75, 75, "cut")?.reached).toBe(true);
    expect(getTargetProgress(74, 75, "cut")?.reached).toBe(true);
    expect(getTargetProgress(76, 75, "cut")?.reached).toBe(false);
    expect(getTargetProgress(75, 75, "bulk")?.reached).toBe(true);
    expect(getTargetProgress(78, 75, "bulk")?.reached).toBe(true);
    expect(getTargetProgress(74, 75, "bulk")?.reached).toBe(false);
  });

  it("uses the magnitude of the difference when maintaining", () => {
    const progress = getTargetProgress(75.4, 75, "maintain");
    expect(progress?.direction).toBeNull();
    expect(progress?.reached).toBe(false);
    expect(progress?.remainingKg).toBeCloseTo(0.4);

    expect(getTargetProgress(75.01, 75, "maintain")?.reached).toBe(true);
  });

  it("infers direction without a goal", () => {
    expect(getTargetProgress(80, 75, null)?.direction).toBe("lose");
    expect(getTargetProgress(70, 75, null)?.direction).toBe("gain");
    expect(getTargetProgress(75, 75, undefined)?.direction).toBeNull();
  });

  it("returns null without both weights", () => {
    expect(getTargetProgress(null, 75, "cut")).toBeNull();
    expect(getTargetProgress(80, null, "cut")).toBeNull();
    expect(getTargetProgress(Number.NaN, 75, "cut")).toBeNull();
  });
});
