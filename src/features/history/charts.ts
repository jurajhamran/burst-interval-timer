import { dayKey } from "./stats";
import type { HistoryEntry } from "./types/types";

/** Selectable windows for the volume chart, in days. */
export type VolumeRange = 7 | 14 | 30 | 90 | 365;

export type VolumeGranularity = "day" | "week" | "month";

export interface VolumePoint {
  key: string;
  /** Short axis tick label. */
  label: string;
  /** Longer label for tooltips and screen readers. */
  fullLabel: string;
  /** Start of the bucket at local midnight, epoch ms. */
  start: number;
  seconds: number;
  sessions: number;
}

export interface VolumeSeries {
  points: VolumePoint[];
  granularity: VolumeGranularity;
  /** Lowercase phrase for prose, e.g. "last 7 days" or "last 12 months". */
  rangeLabel: string;
  /** Capitalized phrase for the card header, e.g. "Last 7 days". */
  rangeTitle: string;
  /** Lowercase phrase for the previous-period comparison in prose. */
  comparisonLabel: string;
}

export interface WorkoutSlice {
  name: string;
  seconds: number;
  sessions: number;
}

export interface RangeDelta {
  currentSeconds: number;
  previousSeconds: number;
  deltaSeconds: number;
}

const DAY_MS = 86_400_000;
const MONTH_BUCKETS = 12;

interface RangeMeta {
  label: string;
  title: string;
  comparison: string;
}

const RANGE_META: Record<VolumeRange, RangeMeta> = {
  7: { label: "last 7 days", title: "Last 7 days", comparison: "previous 7 days" },
  14: {
    label: "last 14 days",
    title: "Last 14 days",
    comparison: "previous 14 days",
  },
  30: {
    label: "last 30 days",
    title: "Last 30 days",
    comparison: "previous 30 days",
  },
  90: {
    label: "last 3 months",
    title: "Last 3 months",
    comparison: "previous 3 months",
  },
  365: {
    label: "last 12 months",
    title: "Last 12 months",
    comparison: "previous 12 months",
  },
};

function startOfLocalDay(ts: number): Date {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Whole local days between two local midnights. DST-safe. */
function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/** Daily buckets for short windows, weekly for a quarter, monthly for a year. */
export function getGranularity(range: VolumeRange): VolumeGranularity {
  if (range <= 14) return "day";
  if (range <= 90) return "week";
  return "month";
}

function monthSeries(
  entries: HistoryEntry[],
  today: Date,
  meta: RangeMeta,
): VolumeSeries {
  const firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  firstMonth.setMonth(firstMonth.getMonth() - (MONTH_BUCKETS - 1));

  const tickFormatter = new Intl.DateTimeFormat(undefined, {
    month: "short",
  });
  const fullFormatter = new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  });

  const points: VolumePoint[] = [];
  for (let index = 0; index < MONTH_BUCKETS; index++) {
    const start = new Date(
      firstMonth.getFullYear(),
      firstMonth.getMonth() + index,
      1,
    );
    points.push({
      key: dayKey(start.getTime()),
      label: tickFormatter.format(start),
      fullLabel: fullFormatter.format(start),
      start: start.getTime(),
      seconds: 0,
      sessions: 0,
    });
  }

  const firstStart = points[0].start;
  const afterLast = new Date(
    firstMonth.getFullYear(),
    firstMonth.getMonth() + MONTH_BUCKETS,
    1,
  ).getTime();

  for (const entry of entries) {
    if (entry.completedAt < firstStart || entry.completedAt >= afterLast) {
      continue;
    }
    const date = new Date(entry.completedAt);
    const index =
      (date.getFullYear() - firstMonth.getFullYear()) * 12 +
      (date.getMonth() - firstMonth.getMonth());
    if (index < 0 || index >= MONTH_BUCKETS) continue;
    points[index].seconds += entry.durationSeconds;
    points[index].sessions += 1;
  }

  return {
    points,
    granularity: "month",
    rangeLabel: meta.label,
    rangeTitle: meta.title,
    comparisonLabel: meta.comparison,
  };
}

/**
 * Sessions and time per bucket for the selected range, oldest first.
 * Buckets without sessions are included with zero values so gaps stay visible.
 *
 * The bucket size follows the range: one per day up to two weeks, one per week
 * up to a quarter, and one per calendar month for a year. The oldest weekly
 * bucket starts at the window edge, so a partial first or current bucket is
 * normal.
 */
export function getVolume(
  entries: HistoryEntry[],
  range: VolumeRange,
  now: number = Date.now(),
): VolumeSeries {
  const meta = RANGE_META[range];
  const today = startOfLocalDay(now);
  const granularity = getGranularity(range);

  if (granularity === "month") {
    return monthSeries(entries, today, meta);
  }

  const bucketDays = granularity === "week" ? 7 : 1;
  const bucketCount = Math.ceil(range / bucketDays);

  const windowStart = new Date(today);
  windowStart.setDate(today.getDate() - (range - 1));
  windowStart.setHours(0, 0, 0, 0);

  const tickFormatter = new Intl.DateTimeFormat(
    undefined,
    granularity === "day" && range <= 7
      ? { weekday: "short" }
      : { month: "short", day: "numeric" },
  );
  const fullFormatter = new Intl.DateTimeFormat(
    undefined,
    { weekday: "short", day: "numeric", month: "short" },
  );

  const points: VolumePoint[] = [];
  for (let index = 0; index < bucketCount; index++) {
    const start = new Date(windowStart);
    start.setDate(windowStart.getDate() + index * bucketDays);
    start.setHours(0, 0, 0, 0);

    points.push({
      key: dayKey(start.getTime()),
      label: tickFormatter.format(start),
      fullLabel:
        granularity === "week"
          ? `Week of ${fullFormatter.format(start)}`
          : fullFormatter.format(start),
      start: start.getTime(),
      seconds: 0,
      sessions: 0,
    });
  }

  for (const entry of entries) {
    const offset = daysBetween(
      windowStart,
      startOfLocalDay(entry.completedAt),
    );
    if (offset < 0 || offset >= range) continue;
    const index = Math.floor(offset / bucketDays);
    if (index < 0 || index >= bucketCount) continue;
    points[index].seconds += entry.durationSeconds;
    points[index].sessions += 1;
  }

  return {
    points,
    granularity,
    rangeLabel: meta.label,
    rangeTitle: meta.title,
    comparisonLabel: meta.comparison,
  };
}

/**
 * Total time and session count per workout name, biggest first.
 * Anything past `limit` is folded into a single "Other" slice.
 */
export function getWorkoutBreakdown(
  entries: HistoryEntry[],
  limit = 5,
): WorkoutSlice[] {
  const byName = new Map<string, WorkoutSlice>();

  for (const entry of entries) {
    const name = entry.workoutName.trim();
    const slice = byName.get(name);
    if (slice) {
      slice.seconds += entry.durationSeconds;
      slice.sessions += 1;
    } else {
      byName.set(name, {
        name,
        seconds: entry.durationSeconds,
        sessions: 1,
      });
    }
  }

  const sorted = [...byName.values()].sort(
    (a, b) => b.seconds - a.seconds || b.sessions - a.sessions,
  );

  const max = Math.max(1, limit);
  if (sorted.length <= max) return sorted;

  const head = sorted.slice(0, max - 1);
  const tail = sorted.slice(max - 1);
  head.push({
    name: "Other",
    seconds: tail.reduce((sum, slice) => sum + slice.seconds, 0),
    sessions: tail.reduce((sum, slice) => sum + slice.sessions, 0),
  });

  return head;
}

/**
 * Compares the last `days` days (including today) against the `days` before
 * them, matching the window shown in the volume chart.
 */
export function getRangeDelta(
  entries: HistoryEntry[],
  days: number,
  now: number = Date.now(),
): RangeDelta {
  const span = Math.max(1, Math.floor(days));
  const today = startOfLocalDay(now);
  const currentStart = new Date(today);
  currentStart.setDate(today.getDate() - (span - 1));
  const previousStart = new Date(currentStart);
  previousStart.setDate(currentStart.getDate() - span);

  const currentFrom = currentStart.getTime();
  const previousFrom = previousStart.getTime();

  let currentSeconds = 0;
  let previousSeconds = 0;

  for (const entry of entries) {
    if (entry.completedAt >= currentFrom) {
      currentSeconds += entry.durationSeconds;
    } else if (entry.completedAt >= previousFrom) {
      previousSeconds += entry.durationSeconds;
    }
  }

  return {
    currentSeconds,
    previousSeconds,
    deltaSeconds: currentSeconds - previousSeconds,
  };
}
