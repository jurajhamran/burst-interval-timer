import { lazy, Suspense } from "react";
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
            {entries.length === 0 ? (
              <TrainingEmpty />
            ) : (
              <Suspense fallback={<ChartsFallback />}>
                <HistoryCharts entries={entries} />
              </Suspense>
            )}
          </TabsContent>

          <TabsContent value="sessions" className="pt-4">
            <HistoryList />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
