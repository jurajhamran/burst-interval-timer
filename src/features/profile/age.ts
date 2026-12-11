import { PROFILE_LIMITS } from "./config";
import { localDateKey } from "./measurements";
import { dateKeySchema } from "./types/types";

/**
 * Age in whole years on the given day. Birthdays on February 29 count as
 * reached on March 1 in non-leap years. Returns null for a missing or
 * malformed birthday. Untrusted values are rejected by `validateDateOfBirth`.
 */
export function getAge(
  dateOfBirth: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (!dateOfBirth) return null;
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null;
  }

  const today = new Date(now);
  let age = today.getFullYear() - year;
  const monthDelta = today.getMonth() + 1 - month;
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age;
}

/**
 * Message for a date of birth that cannot be stored, or null when valid.
 * Age limits are checked here instead of in the Zod schema because they
 * depend on today's date.
 */
export function validateDateOfBirth(
  value: string,
  now: number = Date.now(),
): string | null {
  if (!dateKeySchema.safeParse(value).success) return "Use a valid date";

  const age = getAge(value, now);
  if (age === null) return "Use a valid date";
  if (age < 0) return "Date of birth cannot be in the future";
  if (age < PROFILE_LIMITS.age.min) {
    return `You must be at least ${PROFILE_LIMITS.age.min} years old.`;
  }
  if (age > PROFILE_LIMITS.age.max) {
    return `Date of birth must be within the last ${PROFILE_LIMITS.age.max} years`;
  }
  return null;
}

/** Min/max values for the native date input, keeping the stored age in range. */
export function dobInputBounds(now: number = Date.now()): {
  min: string;
  max: string;
} {
  const earliest = new Date(now);
  earliest.setFullYear(earliest.getFullYear() - PROFILE_LIMITS.age.max);
  return { min: localDateKey(earliest.getTime()), max: localDateKey(now) };
}
