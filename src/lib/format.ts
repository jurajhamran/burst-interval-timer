export const formatDuration = (total: number) => {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

/**
 * Exact duration for tooltips: `m:ss` under an hour, then compact words such
 * as `1h 34m` so long buckets never read as `94:30`.
 */
export const formatDurationLong = (total: number) => {
  const seconds = Math.max(0, Math.round(total));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return m === 0 ? `${h}h` : `${h}h ${m}m`;
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};
