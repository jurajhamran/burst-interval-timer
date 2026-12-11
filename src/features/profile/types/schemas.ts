import { z } from "zod";
import { DEFAULT_UNITS, PROFILE_LIMITS } from "../config";

export const GenderSchema = z.enum([
  "male",
  "female",
  "other",
  "prefer_not_to_say",
]);
export type Gender = z.infer<typeof GenderSchema>;

export const UnitsSchema = z.enum(["metric", "imperial"]);
export type Units = z.infer<typeof UnitsSchema>;

export const WeightGoalSchema = z.enum(["cut", "maintain", "bulk"]);
export type WeightGoal = z.infer<typeof WeightGoalSchema>;

export const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  }, "Use a valid date");

const optionalEmailSchema = z
  .string()
  .trim()
  .max(PROFILE_LIMITS.email.max)
  .refine(
    (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    "Use a valid email address",
  )
  .nullable()
  .optional();

const optionalPhotoUrlSchema = z
  .string()
  .trim()
  .max(PROFILE_LIMITS.photoURL.max)
  .nullable()
  .optional();

export const WeightEntrySchema = z.object({
  date: dateKeySchema,
  weightKg: z
    .number()
    .finite()
    .min(PROFILE_LIMITS.weightKg.min, {
      message: `Weight must be at least ${PROFILE_LIMITS.weightKg.min} kg`,
    })
    .max(PROFILE_LIMITS.weightKg.max, {
      message: `Weight must be ${PROFILE_LIMITS.weightKg.max} kg or less`,
    }),
  updatedAt: z.number().int().nonnegative().default(0),
});
export type WeightEntry = z.infer<typeof WeightEntrySchema>;

export const WeightValueSchema = WeightEntrySchema.shape.weightKg;

export const TargetWeightValueSchema = z
  .number()
  .finite()
  .min(PROFILE_LIMITS.weightKg.min, {
    message: `Target weight must be at least ${PROFILE_LIMITS.weightKg.min} kg`,
  })
  .max(PROFILE_LIMITS.weightKg.max, {
    message: `Target weight must be ${PROFILE_LIMITS.weightKg.max} kg or less`,
  });

export const UserProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(PROFILE_LIMITS.displayName.max)
    .nullable()
    .optional(),
  email: optionalEmailSchema,
  photoURL: optionalPhotoUrlSchema,
  heightCm: z
    .number()
    .finite()
    .min(PROFILE_LIMITS.heightCm.min, {
      message: `Height must be at least ${PROFILE_LIMITS.heightCm.min} cm`,
    })
    .max(PROFILE_LIMITS.heightCm.max, {
      message: `Height must be ${PROFILE_LIMITS.heightCm.max} cm or less`,
    })
    .nullable()
    .optional(),
  gender: GenderSchema.nullable().optional(),
  dateOfBirth: dateKeySchema.nullable().optional(),
  targetWeightKg: TargetWeightValueSchema.nullable().optional(),
  goal: WeightGoalSchema.nullable().optional(),
  units: UnitsSchema.default(DEFAULT_UNITS),
  updatedAt: z.number().int().nonnegative().default(0),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const BodyDetailsSchema = z.object({
  heightCm: UserProfileSchema.shape.heightCm,
  gender: UserProfileSchema.shape.gender,
  dateOfBirth: UserProfileSchema.shape.dateOfBirth,
  units: UnitsSchema,
});
export type BodyDetails = z.infer<typeof BodyDetailsSchema>;

export const AuthUserSchema = z.object({
  uid: z.string().min(1),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  photoURL: z.string().nullable(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const UserDocSchema = UserProfileSchema.extend({
  createdAt: z.number().int().nonnegative().default(0),
});
export type UserDoc = z.infer<typeof UserDocSchema>;

export const UserSchema = z.object({
  uid: z.string().min(1),
  profile: UserProfileSchema,
  measurements: z.array(WeightEntrySchema),
});
export type User = z.infer<typeof UserSchema>;

export const DEFAULT_PROFILE: UserProfile = UserProfileSchema.parse({
  goal: null,
  units: DEFAULT_UNITS,
  updatedAt: 0,
});
