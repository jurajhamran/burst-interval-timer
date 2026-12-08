import { describe, it, expect } from "vitest";
import {
  WEIGHT_GOAL_LABELS,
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
