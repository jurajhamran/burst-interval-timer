import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CalendarIcon, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useProfileStore } from "../store";
import {
  formatWeight,
  latestMeasurement,
  localDateKey,
  measurementTrend,
  parseDateKey,
  weightForInput,
  weightInputToKg,
} from "../measurements";
import { WeightEntrySchema } from "../types/types";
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

export function WeightCard() {
  const profile = useProfileStore((state) => state.profile);
  const measurements = useProfileStore((state) => state.measurements);
  const addMeasurement = useProfileStore((state) => state.addMeasurement);
  const deleteMeasurement = useProfileStore((state) => state.deleteMeasurement);

  const units = profile.units;
  const latest = latestMeasurement(measurements);
  const trend = measurementTrend(measurements, 30);

  const [date, setDate] = useState(localDateKey());
  const [weight, setWeight] = useState("");
  const [error, setError] = useState<string | null>(null);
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
    const value = Number(weight);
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

  return (
    <section className="rounded-2xl border border-line bg-surface-2 p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Weight</h2>
          <p className="text-xs text-muted-foreground">
            Log one measurement per day.
          </p>
        </div>
        {latest && (
          <div className="text-right">
            <p className="text-lg font-bold tabular-nums">
              {formatWeight(latest.weightKg, units)}
            </p>
            <p className="text-[0.7rem] text-muted-foreground">
              {formatMeasurementDate(latest.date)}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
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
            type="number"
            inputMode="decimal"
            step="0.1"
            placeholder={units === "imperial" ? "165" : "75"}
            value={weight}
            aria-invalid={!!error}
            aria-describedby={error ? "weight-error" : undefined}
            onChange={(event) => setWeight(event.target.value)}
          />
        </Field>
      </div>

      {error && (
        <FieldError id="weight-error" className="mt-2 text-xs">
          {error}
        </FieldError>
      )}

      <Button
        variant="secondary"
        size="md"
        className="mt-3 w-full"
        onClick={handleSave}
      >
        Save weight
      </Button>

      <WeightTrend entries={trend} units={units} />

      {measurements.length > 0 ? (
        <div className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface-3/40">
          {measurements.slice(0, 7).map((entry) => (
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
                  onClick={() => deleteMeasurement(entry.date)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Log your weight to see a trend.
        </p>
      )}
    </section>
  );
}
