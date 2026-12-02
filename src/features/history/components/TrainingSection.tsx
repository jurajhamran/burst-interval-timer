import { lazy, Suspense, useCallback, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChartColumn, Dumbbell } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HistoryList } from "./HistoryList";
import type { HistoryEntry } from "../types/types";

const HistoryCharts = lazy(
  () => import("@/features/history/components/HistoryCharts"),
);

function ChartsFallback() {
  return (
    <div className="w-full space-y-4" aria-hidden>
      <div className="h-[292px] w-full rounded-xl border border-line bg-surface-3/40" />
      <div className="h-[196px] w-full rounded-xl border border-line bg-surface-3/40" />
    </div>
  );
}

function TrainingEmpty() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
      <ChartColumn className="size-10 text-muted-foreground" />
      <div>
        <p className="font-semibold">No sessions yet</p>
        <p className="text-sm text-muted-foreground">
          Finish a workout and it shows up here.
        </p>
      </div>
      <Link
        to="/"
        className="text-sm font-medium text-fg underline decoration-brand decoration-2 underline-offset-4 hover:text-muted-foreground"
      >
        Browse workouts
      </Link>
    </div>
  );
}

export function TrainingSection({ entries }: { entries: HistoryEntry[] }) {
  // The sessions tab mirrors the overview's rendered height so the card does
  // not grow with every session; the list scrolls inside that space instead.
  const [overviewHeight, setOverviewHeight] = useState<number | null>(null);

  const measureOverview = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const height = Math.round(entry.contentRect.height);
      if (height > 0) setOverviewHeight(height);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2.5 border-b border-line p-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-work/10 text-work">
          <Dumbbell className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold leading-tight">Training</h2>
          <p className="text-xs text-muted-foreground">
            Charts and session history
          </p>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="overview">
          <TabsList
            variant="line"
            className="w-full justify-start gap-5 border-b border-line"
          >
            <TabsTrigger
              value="overview"
              className="flex-none px-0 pb-2 after:bg-brand"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="sessions"
              className="flex-none px-0 pb-2 after:bg-brand"
            >
              Sessions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="pt-4">
            <div ref={measureOverview} data-testid="training-overview">
              {entries.length === 0 ? (
                <TrainingEmpty />
              ) : (
                <Suspense fallback={<ChartsFallback />}>
                  <HistoryCharts entries={entries} />
                </Suspense>
              )}
            </div>
          </TabsContent>

          <TabsContent value="sessions" className="pt-4">
            <div
              data-testid="sessions-scroll"
              role="region"
              aria-label="Session history"
              tabIndex={0}
              className="overflow-y-auto outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              style={{ height: overviewHeight ?? 512 }}
            >
              <HistoryList />
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
