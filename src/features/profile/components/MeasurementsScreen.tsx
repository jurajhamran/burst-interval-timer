import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/features/toast/store";
import { useProfileStore } from "../store";
import {
  formatMeasurementDate,
  formatWeight,
  normalizeWeightInput,
  sortMeasurements,
  weightForInput,
  weightInputToKg,
} from "../measurements";
import { WeightEntrySchema } from "../types/types";

export function MeasurementsScreen() {
  const profile = useProfileStore((state) => state.profile);
  const measurements = useProfileStore((state) => state.measurements);
  const addMeasurement = useProfileStore((state) => state.addMeasurement);
  const deleteMeasurement = useProfileStore((state) => state.deleteMeasurement);

  const units = profile.units;
  const sorted = sortMeasurements(measurements);

  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [weight, setWeight] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleteDate, setDeleteDate] = useState<string | null>(null);

  const startEdit = (dateKey: string, weightKg: number) => {
    setEditingDate(dateKey);
    setWeight(String(weightForInput(weightKg, units)));
    setError(null);
  };

  const cancelEdit = () => {
    setEditingDate(null);
    setWeight("");
    setError(null);
  };

  const saveEdit = () => {
    if (!editingDate) return;

    const normalizedWeight = normalizeWeightInput(weight);
    const value = Number(normalizedWeight);

    if (normalizedWeight === "" || !Number.isFinite(value)) {
      setError("Enter a valid weight");
      return;
    }

    const parsed = WeightEntrySchema.safeParse({
      date: editingDate,
      weightKg: weightInputToKg(value, units),
      updatedAt: Date.now(),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid weight");
      return;
    }

    addMeasurement(parsed.data.weightKg, parsed.data.date);
    toast.success("Weight updated");
    cancelEdit();
  };

  const confirmDelete = () => {
    if (deleteDate) {
      deleteMeasurement(deleteDate);
      toast.success("Weight entry deleted");
    }
    setDeleteDate(null);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Measurements"
        left={
          <Link
            to="/profile"
            aria-label="Back to profile"
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-3 hover:text-fg"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
        }
      />

      <div className="space-y-4 pb-6">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {sorted.length === 0
              ? "No weight entries yet."
              : "All weight entries, newest first."}
          </p>
          {sorted.length > 0 && (
            <span className="shrink-0 text-sm font-medium text-muted-foreground">
              Total: {sorted.length}
            </span>
          )}
        </div>

        {sorted.length === 0 ? (
          <Link
            to="/profile"
            className="inline-flex text-sm font-medium text-brand hover:underline"
          >
            Log your first weight
          </Link>
        ) : (
          <div
            data-testid="all-weight-entries"
            className="divide-y divide-line rounded-2xl border border-line bg-surface-2"
          >
            {sorted.map((entry) =>
              editingDate === entry.date ? (
                <div key={entry.date} className="space-y-3 px-4 py-4">
                  <p className="text-sm font-medium">
                    {formatMeasurementDate(entry.date)}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      id={`weight-edit-${entry.date}`}
                      name="weight"
                      aria-label={`Weight for ${entry.date}`}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      autoFocus
                      value={weight}
                      aria-invalid={!!error}
                      aria-describedby={
                        error ? `weight-edit-error-${entry.date}` : undefined
                      }
                      onChange={(event) =>
                        setWeight(normalizeWeightInput(event.target.value))
                      }
                      className="max-w-32"
                    />
                    <span className="text-sm text-muted-foreground">
                      {units === "imperial" ? "lb" : "kg"}
                    </span>
                    <div className="ml-auto flex items-center gap-2">
                      <Button size="sm" onClick={saveEdit}>
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={cancelEdit}>
                        Cancel
                      </Button>
                    </div>
                  </div>

                  {error && (
                    <FieldError
                      id={`weight-edit-error-${entry.date}`}
                      className="text-xs"
                    >
                      {error}
                    </FieldError>
                  )}
                </div>
              ) : (
                <div
                  key={entry.date}
                  data-testid="weight-entry"
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium tabular-nums">
                      {formatWeight(entry.weightKg, units)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatMeasurementDate(entry.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit weight for ${entry.date}`}
                      onClick={() => startEdit(entry.date, entry.weightKg)}
                      className="text-muted-foreground hover:text-fg"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete weight for ${entry.date}`}
                      onClick={() => setDeleteDate(entry.date)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>

      <AlertDialog
        open={deleteDate !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteDate(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this weight entry?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteDate(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
