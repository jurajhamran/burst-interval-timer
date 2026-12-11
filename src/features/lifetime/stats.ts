import type { LifetimeRecord } from "./types/types";

/**
 * Record id used when history from before the counters existed is converted
 * into a starting contribution. It is intentionally shared between devices:
 * merging the same id takes the highest counts, so two devices upgrading with
 * the same synced history do not double-count it.
 */
export const LEGACY_LIFETIME_ID = "migrated-history";

export interface LifetimeTotals {
  sessions: number;
  seconds: number;
}

/** Lifetime totals summed across every device that reported data. */
export function lifetimeTotals(devices: LifetimeRecord[]): LifetimeTotals {
  return devices.reduce<LifetimeTotals>(
    (totals, device) => ({
      sessions: totals.sessions + device.sessions,
      seconds: totals.seconds + device.seconds,
    }),
    { sessions: 0, seconds: 0 },
  );
}

/**
 * Union of local and remote device records keyed by id. Counters only grow, so
 * each field keeps its highest value; that makes merging idempotent and avoids
 * dropping an increment when two tabs or devices write close together.
 */
export function mergeLifetimeRecords(
  local: LifetimeRecord[],
  remote: LifetimeRecord[],
): LifetimeRecord[] {
  const byId = new Map<string, LifetimeRecord>();

  for (const record of [...local, ...remote]) {
    const existing = byId.get(record.id);
    if (!existing) {
      byId.set(record.id, record);
      continue;
    }

    byId.set(record.id, {
      id: record.id,
      sessions: Math.max(existing.sessions, record.sessions),
      seconds: Math.max(existing.seconds, record.seconds),
      updatedAt: Math.max(existing.updatedAt, record.updatedAt),
    });
  }

  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}
