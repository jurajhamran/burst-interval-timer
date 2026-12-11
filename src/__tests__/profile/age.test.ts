import { describe, expect, it } from "vitest";
import {
  dobInputBounds,
  getAge,
  validateDateOfBirth,
} from "@/features/profile/age";

const now = new Date(2026, 11, 10, 12).getTime();

describe("getAge", () => {
  it("counts a birthday reached today", () => {
    expect(getAge("1996-12-10", now)).toBe(30);
  });

  it("does not count a birthday that has not arrived yet", () => {
    expect(getAge("1996-12-11", now)).toBe(29);
  });

  it("counts a birthday earlier in the year", () => {
    expect(getAge("1996-01-01", now)).toBe(30);
  });

  it("treats a February 29 birthday as reached on March 1 in common years", () => {
    expect(getAge("2000-02-29", new Date(2026, 1, 28).getTime())).toBe(25);
    expect(getAge("2000-02-29", new Date(2026, 2, 1).getTime())).toBe(26);
  });

  it("returns null for missing or malformed values", () => {
    expect(getAge(null, now)).toBeNull();
    expect(getAge(undefined, now)).toBeNull();
    expect(getAge("", now)).toBeNull();
    expect(getAge("not-a-date", now)).toBeNull();
  });
});

describe("validateDateOfBirth", () => {
  it("accepts a birth date inside the age limits", () => {
    expect(validateDateOfBirth("1996-01-01", now)).toBeNull();
    expect(validateDateOfBirth("2013-12-10", now)).toBeNull();
    expect(validateDateOfBirth("1906-12-10", now)).toBeNull();
  });

  it("rejects impossible and malformed dates", () => {
    expect(validateDateOfBirth("1996-02-30", now)).toBe("Use a valid date");
    expect(validateDateOfBirth("01-01-1996", now)).toBe("Use a valid date");
  });

  it("rejects future dates", () => {
    expect(validateDateOfBirth("2026-12-11", now)).toBe(
      "Date of birth cannot be in the future",
    );
  });

  it("enforces the minimum and maximum age", () => {
    expect(validateDateOfBirth("2014-12-10", now)).toBe(
      "You must be at least 13 years old.",
    );
    expect(validateDateOfBirth("1905-12-10", now)).toBe(
      "Date of birth must be within the last 120 years",
    );
  });
});

describe("dobInputBounds", () => {
  it("spans the maximum age up to today", () => {
    expect(dobInputBounds(now)).toEqual({
      min: "1906-12-10",
      max: "2026-12-10",
    });
  });
});
