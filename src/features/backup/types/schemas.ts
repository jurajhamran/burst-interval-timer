import { z } from "zod";

/**
 * Training preferences that travel with a backup. Device-only state such as the
 * theme and the last-backup timestamp is intentionally left out.
 */
export const BackupSettingsSchema = z.object({
  soundEnabled: z.boolean().default(true),
  countdownSoundEnabled: z.boolean().default(true),
  volume: z.number().min(0).max(1).default(0.8),
  vibrationEnabled: z.boolean().default(true),
  confettiEnabled: z.boolean().default(true),
});

export type BackupSettings = z.infer<typeof BackupSettingsSchema>;

export const BackupSchema = z.object({
  app: z.literal("tabata-timer"),
  version: z.number(),
  exportedAt: z.string(),
  workouts: z.array(z.unknown()),
  history: z.array(z.unknown()),
  profile: z.unknown().optional(),
  measurements: z.array(z.unknown()).optional(),
  lifetime: z.array(z.unknown()).optional(),
  settings: z.unknown().optional(),
});

export type BackupFile = z.infer<typeof BackupSchema>;
