import { describe, it, expect } from "vitest";
import {
  AuthUserSchema,
  BodyDetailsSchema,
  DEFAULT_PROFILE,
  UserProfileSchema,
  UserSchema,
  WeightEntrySchema,
} from "@/features/profile/types/types";

describe("WeightEntrySchema", () => {
  it("accepts a valid daily entry", () => {
    const parsed = WeightEntrySchema.parse({
      date: "2024-02-29",
      weightKg: 75.5,
      updatedAt: 1700000000000,
    });
    expect(parsed).toEqual({
      date: "2024-02-29",
      weightKg: 75.5,
      updatedAt: 1700000000000,
    });
  });

  it("defaults updatedAt to 0", () => {
    const parsed = WeightEntrySchema.parse({
      date: "2024-01-01",
      weightKg: 70,
    });
    expect(parsed.updatedAt).toBe(0);
  });

  it("rejects impossible dates and malformed keys", () => {
    for (const date of ["2023-02-29", "2024-13-01", "2024-1-1", "01-01-2024"]) {
      expect(
        WeightEntrySchema.safeParse({ date, weightKg: 70 }).success,
      ).toBe(false);
    }
  });

  it("enforces weight bounds", () => {
    const date = "2024-01-01";
    expect(WeightEntrySchema.safeParse({ date, weightKg: 19.9 }).success).toBe(
      false,
    );
    expect(WeightEntrySchema.safeParse({ date, weightKg: 400.1 }).success).toBe(
      false,
    );
    expect(WeightEntrySchema.safeParse({ date, weightKg: 20 }).success).toBe(
      true,
    );
    expect(WeightEntrySchema.safeParse({ date, weightKg: 400 }).success).toBe(
      true,
    );
    expect(
      WeightEntrySchema.safeParse({ date, weightKg: Number.NaN }).success,
    ).toBe(false);
  });
});

describe("UserProfileSchema", () => {
  it("defaults units to metric and updatedAt to 0", () => {
    const parsed = UserProfileSchema.parse({});
    expect(parsed.units).toBe("metric");
    expect(parsed.updatedAt).toBe(0);
    expect(parsed.goal).toBeUndefined();
  });

  it("accepts a weight goal or no goal", () => {
    for (const goal of ["cut", "maintain", "bulk", null] as const) {
      expect(UserProfileSchema.safeParse({ goal }).success).toBe(true);
    }
    expect(UserProfileSchema.safeParse({ goal: "fatloss" }).success).toBe(
      false,
    );
  });

  it("accepts optional body details", () => {
    const parsed = UserProfileSchema.parse({
      heightCm: 180,
      gender: "female",
      dateOfBirth: "1996-01-01",
      targetWeightKg: 72.5,
      units: "imperial",
      displayName: "  Sam  ",
    });
    expect(parsed.heightCm).toBe(180);
    expect(parsed.gender).toBe("female");
    expect(parsed.dateOfBirth).toBe("1996-01-01");
    expect(parsed.targetWeightKg).toBe(72.5);
    expect(parsed.units).toBe("imperial");
    expect(parsed.displayName).toBe("Sam");
  });

  it("rejects out-of-range body details", () => {
    expect(UserProfileSchema.safeParse({ heightCm: 49 }).success).toBe(false);
    expect(UserProfileSchema.safeParse({ heightCm: 251 }).success).toBe(false);
    expect(
      UserProfileSchema.safeParse({ targetWeightKg: 19.9 }).success,
    ).toBe(false);
    expect(
      UserProfileSchema.safeParse({ targetWeightKg: 400.1 }).success,
    ).toBe(false);
    expect(
      UserProfileSchema.safeParse({ targetWeightKg: Number.NaN }).success,
    ).toBe(false);
    for (const dateOfBirth of ["1996-02-30", "01-01-1996", "1996-1-1"]) {
      expect(UserProfileSchema.safeParse({ dateOfBirth }).success).toBe(false);
    }
    expect(UserProfileSchema.safeParse({ gender: "unknown" }).success).toBe(
      false,
    );
  });

  it("validates optional email", () => {
    expect(UserProfileSchema.safeParse({ email: "a@b.co" }).success).toBe(true);
    expect(UserProfileSchema.safeParse({ email: null }).success).toBe(true);
    expect(UserProfileSchema.safeParse({ email: "not-an-email" }).success).toBe(
      false,
    );
  });
});

describe("BodyDetailsSchema", () => {
  it("accepts cleared optional fields", () => {
    const parsed = BodyDetailsSchema.parse({
      heightCm: null,
      gender: null,
      dateOfBirth: null,
      units: "metric",
    });
    expect(parsed.heightCm).toBeNull();
    expect(parsed.dateOfBirth).toBeNull();
  });

  it("requires units", () => {
    expect(
      BodyDetailsSchema.safeParse({
        heightCm: 180,
        gender: "male",
        dateOfBirth: "1996-01-01",
      }).success,
    ).toBe(false);
  });
});

describe("user schemas", () => {
  it("provides a default profile", () => {
    expect(DEFAULT_PROFILE.units).toBe("metric");
    expect(DEFAULT_PROFILE.goal).toBeNull();
    expect(DEFAULT_PROFILE.updatedAt).toBe(0);
  });

  it("drops a legacy numeric age", () => {
    const parsed = UserProfileSchema.parse({ age: 30, units: "metric" });
    expect(parsed).not.toHaveProperty("age");
    expect(parsed.dateOfBirth).toBeUndefined();
  });

  it("validates an auth user", () => {
    expect(
      AuthUserSchema.safeParse({
        uid: "abc",
        displayName: null,
        email: null,
        photoURL: null,
      }).success,
    ).toBe(true);
    expect(
      AuthUserSchema.safeParse({
        uid: "",
        displayName: null,
        email: null,
        photoURL: null,
      }).success,
    ).toBe(false);
  });

  it("validates a full user document", () => {
    const parsed = UserSchema.parse({
      uid: "abc",
      profile: { units: "metric" },
      measurements: [{ date: "2024-01-01", weightKg: 70 }],
    });
    expect(parsed.measurements).toHaveLength(1);
  });
});
