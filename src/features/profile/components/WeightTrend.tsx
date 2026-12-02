import type { WeightEntry } from "../types/types";
import { formatWeight } from "../measurements";
import type { Units } from "../types/types";

export function WeightTrend({
  entries,
  units,
}: {
  entries: WeightEntry[];
  units: Units;
}) {
  if (entries.length < 2) return null;

  const width = 300;
  const height = 96;
  const padding = 8;
  const values = entries.map((entry) => entry.weightKg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const points = entries.map((entry, index) => {
    const x =
      padding +
      (index / Math.max(1, entries.length - 1)) * (width - padding * 2);
    const y =
      height -
      padding -
      ((entry.weightKg - min) / span) * (height - padding * 2);
    return { x, y, entry };
  });

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${padding},${height - padding} ${line} ${width - padding},${height - padding}`;
  const first = entries[0];
  const last = entries[entries.length - 1];

  return (
    <figure className="mt-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Weight trend from ${formatWeight(first.weightKg, units)} to ${formatWeight(last.weightKg, units)}`}
        className="h-24 w-full text-brand"
        preserveAspectRatio="none"
      >
        <title>Weight trend</title>
        <polygon points={area} fill="currentColor" opacity="0.12" />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {points.map((point) => (
          <circle
            key={point.entry.date}
            cx={point.x}
            cy={point.y}
            r="2.5"
            fill="currentColor"
          />
        ))}
      </svg>
      <figcaption className="sr-only">
        Weight trend across {entries.length} entries.
      </figcaption>
    </figure>
  );
}
