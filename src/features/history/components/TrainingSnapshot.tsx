import { Flame } from "lucide-react";
import { formatDuration } from "@/lib/format";
import type { LifetimeTotals } from "@/features/lifetime/stats";
import { getStats } from "../stats";
import type { HistoryEntry } from "../types/types";

function formatTotal(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  }
  return formatDuration(seconds);
}

export function TrainingSnapshot({
  entries,
  lifetime,
}: {
  entries: HistoryEntry[];
  lifetime: LifetimeTotals;
}) {
  const stats = getStats(entries, Date.now());

  return (
    <section
      aria-label="Training snapshot"
      data-testid="training-snapshot"
      className="grid grid-cols-3 divide-x divide-line border-y border-line py-3"
    >
      <div className="px-2 text-center">
        <div
          data-testid="lifetime-sessions"
          className="text-2xl font-bold tabular-nums"
        >
          {lifetime.sessions}
        </div>
        <div className="text-xs text-muted-foreground">Sessions</div>
      </div>
      <div className="px-2 text-center">
        <div
          data-testid="lifetime-time"
          className="text-2xl font-bold tabular-nums"
        >
          {formatTotal(lifetime.seconds)}
        </div>
        <div className="text-xs text-muted-foreground">Total time</div>
      </div>
      <div className="px-2 text-center">
        <div className="flex items-center justify-center gap-1 text-2xl font-bold tabular-nums">
          <Flame className="size-5 text-work" />
          {stats.streak}
        </div>
        <div className="text-xs text-muted-foreground">Day streak</div>
      </div>
    </section>
  );
}
