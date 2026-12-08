import type { Units, WeightEntry } from "./types/types";

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

export function localDateKey(now: number = Date.now()): string {
  const date = new Date(now);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function isSameYear(a: string, b: string): boolean {
  return a.slice(0, 4) === b.slice(0, 4);
}

export function formatMeasurementDate(
  dateKey: string,
  options: { omitYear?: boolean } = {},
): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    ...(options.omitYear ? {} : { year: "numeric" }),
  }).format(parseDateKey(dateKey));
}

export function kgToLb(kg: number): number {
  return kg / KG_PER_LB;
}

export function lbToKg(lb: number): number {
  return lb * KG_PER_LB;
}

export function cmToInches(cm: number): number {
  return cm / CM_PER_INCH;
}

export function inchesToCm(inches: number): number {
  return inches * CM_PER_INCH;
}

export function formatWeight(kg: number, units: Units): string {
  return units === "imperial"
    ? `${kgToLb(kg).toFixed(1)} lb`
    : `${kg.toFixed(1)} kg`;
}

export function formatHeight(cm: number, units: Units): string {
  if (units === "metric") return `${Math.round(cm)} cm`;
  const totalInches = Math.round(cmToInches(cm));
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet} ft ${inches} in`;
}

export type BmiCategory = "underweight" | "healthy" | "overweight" | "obese";

export interface BmiSummary {
  value: number;
  category: BmiCategory;
  label: string;
}

const BMI_LABELS: Record<BmiCategory, string> = {
  underweight: "Underweight",
  healthy: "Healthy",
  overweight: "Overweight",
  obese: "Obese",
};

/** BMI rounded to one decimal, or null when height or weight is missing. */
export function calculateBmi(
  weightKg: number | null | undefined,
  heightCm: number | null | undefined,
): number | null {
  if (
    weightKg == null ||
    heightCm == null ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    weightKg <= 0 ||
    heightCm <= 0
  ) {
    return null;
  }

  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function bmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return "underweight";
  if (bmi < 25) return "healthy";
  if (bmi < 30) return "overweight";
  return "obese";
}

export function getBmiSummary(
  weightKg: number | null | undefined,
  heightCm: number | null | undefined,
): BmiSummary | null {
  const value = calculateBmi(weightKg, heightCm);
  if (value === null) return null;
  const category = bmiCategory(value);
  return { value, category, label: BMI_LABELS[category] };
}

/**
 * Sanitizes a weight input value. Keeps digits and a single decimal
 * separator (dot or comma, normalized to a dot) with at most one decimal
 * place, so `76,6` and `76.66` both become usable values.
 */
export function normalizeWeightInput(value: string): string {
  const normalized = value.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const [whole, ...fraction] = normalized.split(".");
  if (fraction.length === 0) return whole;
  return `${whole}.${fraction.join("").slice(0, 1)}`;
}

/** Value shown in a weight input, in the user's preferred units. */
export function weightForInput(kg: number, units: Units): number {
  const value = units === "imperial" ? kgToLb(kg) : kg;
  return Math.round(value * 10) / 10;
}

export function weightInputToKg(value: number, units: Units): number {
  return units === "imperial" ? lbToKg(value) : value;
}

export function heightToInputs(
  cm: number | null | undefined,
): { cm: string; feet: string; inches: string } {
  if (cm === null || cm === undefined) {
    return { cm: "", feet: "", inches: "" };
  }
  const totalInches = cmToInches(cm);
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round((totalInches - feet * 12) * 10) / 10;
  return {
    cm: String(Math.round(cm * 10) / 10),
    feet: String(feet),
    inches: String(inches),
  };
}

export function heightInputsToCm(
  cmValue: string,
  feetValue: string,
  inchesValue: string,
  units: Units,
): number | null {
  if (units === "metric") {
    if (cmValue.trim() === "") return null;
    return Number(cmValue);
  }

  const feet = feetValue.trim() === "" ? 0 : Number(feetValue);
  const inches = inchesValue.trim() === "" ? 0 : Number(inchesValue);
  if (
    (feetValue.trim() === "" && inchesValue.trim() === "") ||
    !Number.isFinite(feet) ||
    !Number.isFinite(inches)
  ) {
    return null;
  }
  return inchesToCm(feet * 12 + inches);
}

export function sortMeasurements(entries: WeightEntry[]): WeightEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date));
}

export function recentMeasurements(
  entries: WeightEntry[],
  limit = 5,
): WeightEntry[] {
  return sortMeasurements(entries).slice(0, limit);
}

export function latestMeasurement(
  entries: WeightEntry[],
): WeightEntry | undefined {
  return sortMeasurements(entries)[0];
}

export function upsertMeasurement(
  entries: WeightEntry[],
  entry: WeightEntry,
): WeightEntry[] {
  const next = entries.filter((item) => item.date !== entry.date);
  next.push(entry);
  return sortMeasurements(next);
}

export function measurementTrend(
  entries: WeightEntry[],
  limit = 30,
): WeightEntry[] {
  return sortMeasurements(entries).slice(0, limit).reverse();
}
