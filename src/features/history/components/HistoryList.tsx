import { useState } from "react";
import { History as HistoryIcon, Trash2 } from "lucide-react";
import { useHistoryStore } from "@/features/history/store";
import { groupByDay } from "@/features/history/stats";
import { formatDuration } from "@/lib/format";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/Button";

export function HistoryList() {
  const entries = useHistoryStore((s) => s.entries);
  const deleteEntry = useHistoryStore((s) => s.deleteEntry);
  const clearHistory = useHistoryStore((s) => s.clearHistory);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  const groups = groupByDay(entries, Date.now());

  return (
    <section className="w-full space-y-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        History
      </h2>

      {entries.length === 0 ? (
        <div className="flex w-full flex-col items-center justify-center gap-3 py-12 text-center">
          <HistoryIcon className="size-12 text-muted-foreground" />
          <p className="font-semibold">No sessions yet</p>
          <p className="text-sm text-muted-foreground">
            Finish a workout and it shows up here.
          </p>
        </div>
      ) : (
        <>
          <div className="w-full space-y-6">
            {groups.map((group) => (
              <div key={group.key} className="w-full">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </h3>
                <div className="w-full rounded-2xl border border-line bg-surface-2 divide-y divide-line overflow-hidden">
                  {group.entries.map((entry) => {
                    const timeOfDay = new Intl.DateTimeFormat(undefined, {
                      hour: "numeric",
                      minute: "2-digit",
                    }).format(new Date(entry.completedAt));
                    return (
                      <div
                        key={entry.id}
                        data-testid="session-entry"
                        className="flex w-full items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">
                            {entry.workoutName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {timeOfDay} · {entry.rounds} rounds
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="tabular-nums text-sm">
                            {formatDuration(entry.durationSeconds)}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Delete entry"
                            onClick={() => setDeleteId(entry.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <Button
            variant="destructive"
            size="md"
            className="w-full"
            onClick={() => setClearOpen(true)}
          >
            Clear history
          </Button>
        </>
      )}

      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteId) deleteEntry(deleteId);
                setDeleteId(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all history?</AlertDialogTitle>
            <AlertDialogDescription>
              This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setClearOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                clearHistory();
                setClearOpen(false);
              }}
            >
              Clear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
