import { z } from "zod";

/**
 * One device's lifetime contribution. Device ids come from the local install,
 * so sessions completed on another device add to the total instead of
 * overwriting it.
 */
export const LifetimeRecordSchema = z.object({
  id: z.string().min(1),
  sessions: z.number().int().nonnegative().default(0),
  seconds: z.number().int().nonnegative().default(0),
  updatedAt: z.number().int().nonnegative().default(0),
});
export type LifetimeRecord = z.infer<typeof LifetimeRecordSchema>;
