import { Link } from "@tanstack/react-router";
import { AlertTriangle, Plus } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getTotalSeconds } from "@/features/timer/engine";
import { toast } from "@/features/toast/store";
import { getCopyName } from "../copyName";
import { encodeWorkout } from "../share";
import { useWorkoutsStore } from "../store";
import type { Workout } from "../types/types";

function ImportError() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface-2 px-5 py-10 text-center">
      <AlertTriangle className="size-9 text-work" aria-hidden />
      <p className="font-semibold">This link is invalid or incomplete.</p>
      <p className="text-sm text-muted-foreground">
        Ask the sender for a new link.
      </p>
      <Link
        to="/"
        className="text-sm font-medium text-fg underline decoration-brand decoration-2 underline-offset-4 hover:text-muted-foreground"
      >
        Back to workouts
      </Link>
    </div>
  );
}

export function ImportWorkoutScreen({
  workout,
  onCancel,
  onImported,
}: {
  workout: Workout | null;
  onCancel: () => void;
  onImported: () => void;
}) {
  if (!workout) {
    return (
      <PageContainer>
        <PageHeader title="Couldn't import workout" />
        <ImportError />
      </PageContainer>
    );
  }

  const totalSeconds = getTotalSeconds(workout);
  const workCount = workout.items.filter((item) => item.type === "work").length;
  const restCount = workout.items.length - workCount;

  const handleAdd = () => {
    const state = useWorkoutsStore.getState();
    const existing = state.workouts;

    // The canonical token doubles as a content fingerprint, so re-opening the
    // same link does not litter the library with identical workouts.
    const token = encodeWorkout(workout);
    if (token && existing.some((item) => encodeWorkout(item) === token)) {
      toast.info("This workout is already in your library");
      onImported();
      return;
    }

    const nameTaken = existing.some(
      (item) =>
        item.name.trim().toLowerCase() === workout.name.trim().toLowerCase(),
    );
    const name = nameTaken
      ? getCopyName(
          workout.name,
          existing.map((item) => item.name),
        )
      : workout.name;

    state.addWorkout({ ...workout, id: crypto.randomUUID(), name });
    toast.success("Workout imported");
    onImported();
  };

  return (
    <PageContainer>
      <PageHeader title="Import workout" />
      <div className="space-y-6 pb-6">
        <section className="rounded-2xl border border-line bg-surface-2 p-5">
          <h2 className="truncate text-xl font-bold">{workout.name}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>
              {workout.rounds} {workout.rounds === 1 ? "round" : "rounds"}
            </span>
            <span aria-hidden>·</span>
            <span>{formatDuration(totalSeconds)} total</span>
            <span aria-hidden>·</span>
            <span>{workCount} work</span>
            <span aria-hidden>·</span>
            <span>{restCount} rest</span>
          </div>

          <ul className="mt-4 max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {workout.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      item.type === "work" ? "bg-work" : "bg-rest",
                    )}
                    aria-hidden
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {formatDuration(item.duration)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            className="flex-1"
            onClick={handleAdd}
          >
            <Plus className="size-4" aria-hidden />
            Add to library
          </Button>
          <Button type="button" variant="secondary" size="md" onClick={onCancel}>
            Cancel
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Shared links aren't verified by Burst. Only add workouts you trust.
        </p>
      </div>
    </PageContainer>
  );
}
