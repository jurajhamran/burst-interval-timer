import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CalendarIcon, ChevronDown, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useProfileStore } from "../store";
import {
  formatWeight,
  latestMeasurement,
  localDateKey,
  measurementTrend,
  normalizeWeightInput,
  parseDateKey,
  sortMeasurements,
  weightForInput,
  weightInputToKg,
} from "../measurements";
import { WeightEntrySchema } from "../types/types";
import type { Units } from "../types/types";
import { toast } from "@/features/toast/store";
import { WeightTrend } from "./WeightTrend";

const WeightDatePicker = lazy(() => import("./WeightDatePicker"));

function formatMeasurementDate(dateKey: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parseDateKey(dateKey));
}

function formatWeightDelta(
  deltaKg: number,
  previousDate: string,
  units: Units,
): string {
  if (Math.abs(deltaKg) < 0.05) {
    return `No change since ${formatMeasurementDate(previousDate)}`;
  }
  const arrow = deltaKg < 0 ? "↓" : "↑";
  return `${arrow} ${formatWeight(Math.abs(deltaKg), units)} since ${formatMeasurementDate(previousDate)}`;
}

export function WeightCard() {
  const profile = useProfileStore((state) => state.profile);
  const measurements = useProfileStore((state) => state.measurements);
  const addMeasurement = useProfileStore((state) => state.addMeasurement);
  const deleteMeasurement = useProfileStore((state) => state.deleteMeasurement);

  const units = profile.units;
  const sorted = sortMeasurements(measurements);
  const latest = latestMeasurement(measurements);
  const previous = sorted[1];
  const trend = measurementTrend(measurements, 30);
  const deltaKg = latest && previous ? latest.weightKg - previous.weightKg : null;

  const [date, setDate] = useState(localDateKey());
  const [weight, setWeight] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [deleteDate, setDeleteDate] = useState<string | null>(null);
  const previousUnits = useRef(units);

  useEffect(() => {
    if (previousUnits.current === units) return;
    const value = Number(weight);
    if (weight.trim() !== "" && Number.isFinite(value)) {
      const kg = weightInputToKg(value, previousUnits.current);
      setWeight(String(weightForInput(kg, units)));
    }
    previousUnits.current = units;
  }, [units, weight]);

  const handleSave = () => {
    const normalizedWeight = normalizeWeightInput(weight);
    const value = Number(normalizedWeight);

    if (normalizedWeight === "" || !Number.isFinite(value)) {
      setError("Enter a valid weight");
      return;
    }

    const parsed = WeightEntrySchema.safeParse({
      date,
      weightKg: weightInputToKg(value, units),
      updatedAt: Date.now(),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid weight");
      return;
    }

    setError(null);
    addMeasurement(parsed.data.weightKg, parsed.data.date);
    toast.success("Weight saved");
  };

  const handleEdit = (dateKey: string, weightKg: number) => {
    setDate(dateKey);
    setWeight(String(weightForInput(weightKg, units)));
    setError(null);
  };

  const visibleEntries = showAll ? sorted : sorted.slice(0, 3);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Latest weight
        </p>
        {latest ? (
          <>
            <p className="mt-1 text-3xl font-bold leading-none tabular-nums">
              {formatWeight(latest.weightKg, units)}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {formatMeasurementDate(latest.date)}
              {deltaKg !== null && previous && (
                <> · {formatWeightDelta(deltaKg, previous.date, units)}</>
              )}
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            Log your first measurement to see a trend.
          </p>
        )}
      </div>

      <WeightTrend entries={trend} units={units} />

      <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
        <Field>
          <FieldLabel
            htmlFor="weight-date"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Date
          </FieldLabel>
          <Suspense
            fallback={
              <Button
                id="weight-date"
                variant="outline"
                size="md"
                className="w-full justify-start gap-2 font-normal"
                disabled
              >
                <CalendarIcon className="size-4 text-muted-foreground" />
                {formatMeasurementDate(date)}
              </Button>
            }
          >
            <WeightDatePicker value={date} onChange={setDate} />
          </Suspense>
        </Field>
        <Field data-invalid={!!error}>
          <FieldLabel
            htmlFor="weight-value"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Weight ({units === "imperial" ? "lb" : "kg"})
          </FieldLabel>
          <Input
            id="weight-value"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder={units === "imperial" ? "165" : "75"}
            value={weight}
            aria-invalid={!!error}
            aria-describedby={error ? "weight-error" : undefined}
            onChange={(event) =>
              setWeight(normalizeWeightInput(event.target.value))
            }
          />
        </Field>
      </div>

      {error && (
        <FieldError id="weight-error" className="text-xs">
          {error}
        </FieldError>
      )}

      <Button
        variant="primary"
        size="md"
        className="w-full sm:w-auto"
        onClick={handleSave}
      >
        Save weight
      </Button>

      {measurements.length > 0 ? (
        <Collapsible defaultOpen className="border-t border-line pt-1">
          <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 py-2 text-left">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent entries
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {measurements.length}
              <ChevronDown className="size-4 transition-transform data-[panel-open]:rotate-180" />
            </span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div
              data-testid="weight-entries"
              className={cn(
                "divide-y divide-line rounded-xl border border-line bg-surface-3/40",
                showAll && "max-h-64 overflow-y-auto",
              )}
            >
              {visibleEntries.map((entry) => (
                <div
                  key={entry.date}
                  data-testid="weight-entry"
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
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
                      onClick={() => handleEdit(entry.date, entry.weightKg)}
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
              ))}
            </div>

            {sorted.length > 3 && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 w-full text-muted-foreground"
                onClick={() => setShowAll((value) => !value)}
              >
                {showAll ? "Show fewer" : `Show all ${sorted.length}`}
              </Button>
            )}
          </CollapsibleContent>
        </Collapsible>
      ) : null}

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
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteDate) deleteMeasurement(deleteDate);
                setDeleteDate(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
