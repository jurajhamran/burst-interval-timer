import { describe, it, expect } from "vitest";
import {
  cmToInches,
  formatHeight,
  formatWeight,
  heightInputsToCm,
  heightToInputs,
  inchesToCm,
  kgToLb,
  latestMeasurement,
  lbToKg,
  localDateKey,
  measurementTrend,
  normalizeWeightInput,
  parseDateKey,
  sortMeasurements,
  upsertMeasurement,
  weightForInput,
  weightInputToKg,
} from "@/features/profile/measurements";
import type { WeightEntry } from "@/features/profile/types/types";

function entry(date: string, weightKg: number, updatedAt = 0): WeightEntry {
  return { date, weightKg, updatedAt };
}

describe("unit conversions", () => {
  it("round-trips kilograms and pounds", () => {
    expect(lbToKg(kgToLb(80))).toBeCloseTo(80, 10);
    expect(kgToLb(0)).toBe(0);
    expect(lbToKg(0)).toBe(0);
  });

  it("round-trips centimetres and inches", () => {
    expect(inchesToCm(cmToInches(180))).toBeCloseTo(180, 10);
  });

  it("converts weight inputs using the active units", () => {
    expect(weightInputToKg(70, "metric")).toBe(70);
    expect(weightInputToKg(154.3, "imperial")).toBeCloseTo(69.99, 1);
    expect(weightForInput(70, "metric")).toBe(70);
    expect(weightForInput(lbToKg(154.3), "imperial")).toBe(154.3);
  });

  it("formats weight and height", () => {
    expect(formatWeight(75, "metric")).toBe("75.0 kg");
    expect(formatWeight(lbToKg(165), "imperial")).toBe("165.0 lb");
    expect(formatHeight(180, "metric")).toBe("180 cm");
    expect(formatHeight(180, "imperial")).toBe("5 ft 11 in");
  });
});

describe("weight inputs", () => {
  it("keeps a single decimal place and normalizes commas", () => {
    expect(normalizeWeightInput("76.6")).toBe("76.6");
    expect(normalizeWeightInput("76,6")).toBe("76.6");
    expect(normalizeWeightInput("76.66")).toBe("76.6");
    expect(normalizeWeightInput("76.")).toBe("76.");
    expect(normalizeWeightInput(".5")).toBe(".5");
  });

  it("strips everything that is not part of a weight", () => {
    expect(normalizeWeightInput("")).toBe("");
    expect(normalizeWeightInput("abc")).toBe("");
    expect(normalizeWeightInput(" 76 kg ")).toBe("76");
    expect(normalizeWeightInput("7.6.6")).toBe("7.6");
  });
});

describe("date keys", () => {
  it("formats local dates with padding", () => {
    expect(localDateKey(new Date(2024, 0, 5, 23, 30).getTime())).toBe(
      "2024-01-05",
    );
    expect(localDateKey(new Date(2024, 11, 31, 0, 5).getTime())).toBe(
      "2024-12-31",
    );
  });

  it("parses a key back to a local date", () => {
    const date = parseDateKey("2024-03-09");
    expect(date.getFullYear()).toBe(2024);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(9);
  });
});

describe("height inputs", () => {
  it("returns empty inputs when height is unset", () => {
    expect(heightToInputs(null)).toEqual({ cm: "", feet: "", inches: "" });
    expect(heightToInputs(undefined)).toEqual({ cm: "", feet: "", inches: "" });
  });

  it("splits centimetres into feet and inches", () => {
    const inputs = heightToInputs(180);
    expect(inputs.cm).toBe("180");
    expect(inputs.feet).toBe("5");
    expect(inputs.inches).toBe("10.9");
  });

  it("reads metric and imperial inputs", () => {
    expect(heightInputsToCm("180", "", "", "metric")).toBe(180);
    expect(heightInputsToCm("", "", "", "metric")).toBeNull();
    expect(heightInputsToCm("", "5", "11", "imperial")).toBeCloseTo(180.34, 2);
    expect(heightInputsToCm("", "5", "", "imperial")).toBe(152.4);
    expect(heightInputsToCm("", "", "6", "imperial")).toBe(15.24);
    expect(heightInputsToCm("", "", "", "imperial")).toBeNull();
    expect(heightInputsToCm("", "abc", "6", "imperial")).toBeNull();
  });
});

describe("measurement collection helpers", () => {
  const entries = [
    entry("2024-01-02", 76),
    entry("2024-01-04", 75),
    entry("2024-01-01", 77),
    entry("2024-01-03", 75.5),
  ];

  it("sorts newest first without mutating the input", () => {
    const sorted = sortMeasurements(entries);
    expect(sorted.map((item) => item.date)).toEqual([
      "2024-01-04",
      "2024-01-03",
      "2024-01-02",
      "2024-01-01",
    ]);
    expect(entries[0].date).toBe("2024-01-02");
  });

  it("finds the latest measurement", () => {
    expect(latestMeasurement(entries)?.date).toBe("2024-01-04");
    expect(latestMeasurement([])).toBeUndefined();
  });

  it("replaces an entry for the same day", () => {
    const next = upsertMeasurement(entries, entry("2024-01-03", 74));
    expect(next).toHaveLength(entries.length);
    expect(next.find((item) => item.date === "2024-01-03")?.weightKg).toBe(74);
    expect(next[0].date).toBe("2024-01-04");
  });

  it("adds a new day and keeps sorting", () => {
    const next = upsertMeasurement(entries, entry("2024-01-05", 74.5));
    expect(next).toHaveLength(entries.length + 1);
    expect(next[0].date).toBe("2024-01-05");
  });

  it("returns a chronological trend window", () => {
    const trend = measurementTrend(entries, 3);
    expect(trend.map((item) => item.date)).toEqual([
      "2024-01-02",
      "2024-01-03",
      "2024-01-04",
    ]);
  });
});
