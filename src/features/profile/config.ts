export const PROFILE_LIMITS = {
  displayName: { max: 80 },
  email: { max: 320 },
  photoURL: { max: 2048 },
  heightCm: { min: 50, max: 250 },
  weightKg: { min: 20, max: 400 },
  age: { min: 13, max: 120 },
} as const;

export const DEFAULT_UNITS = "metric" as const;
