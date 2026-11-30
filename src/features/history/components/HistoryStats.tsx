import { lazy, Suspense } from "react";
import { Flame } from "lucide-react";
import { getStats } from "../stats";
import { formatDuration } from "@/lib/format";
import type { HistoryEntry } from "../types/types";

const HistoryCharts = lazy(
  () => import("@/features/history/components/HistoryCharts"),
);

function formatTotal(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  }
  return formatDuration(seconds);
}

function ChartsFallback() {
  return (
    <div className="w-full space-y-6" aria-hidden>
      <div className="h-[292px] w-full rounded-2xl border border-line bg-surface-2" />
      <div className="h-[196px] w-full rounded-2xl border border-line bg-surface-2" />
    </div>
  );
}

export function HistoryStats({ entries }: { entries: HistoryEntry[] }) {
  const stats = getStats(entries, Date.now());

  return (
    <div className="w-full space-y-6">
      <div className="w-full rounded-2xl border border-line bg-surface-2 p-4">
        <div className="grid w-full grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold tabular-nums">
              {stats.sessions}
            </div>
            <div className="text-xs text-muted-foreground">Sessions</div>
          </div>
          <div>
            <div className="text-2xl font-bold tabular-nums">
              {formatTotal(stats.totalSeconds)}
            </div>
            <div className="text-xs text-muted-foreground">Total time</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-2xl font-bold tabular-nums">
              <Flame className="size-5 text-work" />
              {stats.streak}
            </div>
            <div className="text-xs text-muted-foreground">Day streak</div>
          </div>
        </div>
      </div>

      {entries.length > 0 && (
        <Suspense fallback={<ChartsFallback />}>
          <HistoryCharts entries={entries} />
        </Suspense>
      )}
    </div>
  );
}
