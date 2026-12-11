import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, CalendarIcon, Target } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { useProfileStore } from "../store";
import {
  WEIGHT_DELTA_EPSILON,
  getTargetProgress,
  weightDeltaProgressLabel,
  weightDeltaTone,
} from "../goal";
import {
  formatMeasurementDate,
  formatWeight,
  getBmiSummary,
  isSameYear,
  latestMeasurement,
  localDateKey,
  measurementTrend,
  normalizeWeightInput,
  recentMeasurements,
  sortMeasurements,
  weightForInput,
  weightInputToKg,
} from "../measurements";
import { WeightEntrySchema } from "../types/types";
import type { Units, WeightGoal } from "../types/types";
import { toast } from "@/features/toast/store";
import { WeightTrend } from "./WeightTrend";
import { BmiIndicator } from "./BmiIndicator";
import { TargetWeightDialog } from "./TargetWeightDialog";

const WeightDatePicker = lazy(() => import("./WeightDatePicker"));

function WeightDelta({
  deltaKg,
  latestDate,
  previousDate,
  units,
  goal,
}: {
  deltaKg: number;
  latestDate: string;
  previousDate: string;
  units: Units;
  goal: WeightGoal | null | undefined;
}) {
  const omitYear = isSameYear(previousDate, latestDate);
  const previousDateLabel = formatMeasurementDate(previousDate, { omitYear });

  if (Math.abs(deltaKg) < WEIGHT_DELTA_EPSILON) {
    return (
      <span data-testid="weight-delta" data-tone="neutral" data-direction="none">
        No change since {previousDateLabel}
      </span>
    );
  }

  const direction = deltaKg < 0 ? "down" : "up";
  const tone = weightDeltaTone(goal, deltaKg);
  const progress = weightDeltaProgressLabel(tone);
  const Arrow = direction === "down" ? ArrowDown : ArrowUp;
  const directionLabel = direction === "down" ? "Down" : "Up";

  return (
    <span
      data-testid="weight-delta"
      data-tone={tone}
      data-direction={direction}
      className={cn(
        "inline-flex flex-wrap items-center gap-x-1 font-medium",
        tone === "positive" && "text-rest",
        tone === "negative" && "text-work",
        tone === "neutral" && "text-muted-foreground",
      )}
    >
      <Arrow className="size-3.5 shrink-0" aria-hidden />
      <span className="sr-only">{directionLabel} </span>
      <span>
        {formatWeight(Math.abs(deltaKg), units)} since{" "}
        {previousDateLabel}
      </span>
      {progress && <span className="font-normal">· {progress}</span>}
    </span>
  );
}

export function WeightCard() {
  const profile = useProfileStore((state) => state.profile);
  const measurements = useProfileStore((state) => state.measurements);
  const addMeasurement = useProfileStore((state) => state.addMeasurement);

  const units = profile.units;
  const goal = profile.goal ?? null;
  const sorted = sortMeasurements(measurements);
  const latest = latestMeasurement(measurements);
  const previous = sorted[1];
  const trend = measurementTrend(measurements, 30);
  const recent = recentMeasurements(measurements, 5);
  const deltaKg = latest && previous ? latest.weightKg - previous.weightKg : null;
  const bmi = getBmiSummary(latest?.weightKg, profile.heightCm);
  const targetKg = profile.targetWeightKg ?? null;
  const targetProgress =
    latest && targetKg !== null
      ? getTargetProgress(latest.weightKg, targetKg, goal)
      : null;

  const [targetOpen, setTargetOpen] = useState(false);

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

  return (
    <div className="space-y-6">
      <section>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-xl border border-line bg-surface-3/40 p-4">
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
                </p>
                {deltaKg !== null && previous && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <WeightDelta
                      deltaKg={deltaKg}
                      latestDate={latest.date}
                      previousDate={previous.date}
                      units={units}
                      goal={goal}
                    />
                  </p>
                )}
                <button
                  type="button"
                  data-testid="target-weight"
                  onClick={() => setTargetOpen(true)}
                  className={cn(
                    "mt-2 inline-flex max-w-full items-baseline gap-1.5 text-left text-xs font-medium hover:underline",
                    targetProgress?.reached
                      ? "text-rest"
                      : "text-muted-foreground",
                  )}
                >
                  <Target
                    className="size-3.5 shrink-0 self-center"
                    aria-hidden
                  />
                  {targetKg === null ? (
                    "Set target weight"
                  ) : (
                    <span className="min-w-0">
                      Target {formatWeight(targetKg, units)}
                      {targetProgress && (
                        <span className="font-normal">
                          {" · "}
                          {targetProgress.reached
                            ? "Goal reached"
                            : `${formatWeight(targetProgress.remainingKg, units)} to go`}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                Log your first measurement to see a trend.
              </p>
            )}
          </div>

          <BmiIndicator summary={bmi} />
        </div>

        {bmi && (
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            BMI is a rough screening measure, not a diagnosis.
          </p>
        )}
      </section>

      {trend.length > 1 && (
        <section className="border-t border-line pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Weight trend
            </h3>
            <span className="text-xs text-muted-foreground">
              {trend.length} entries
            </span>
          </div>
          <WeightTrend entries={trend} units={units} />
        </section>
      )}

      <section className="space-y-4 border-t border-line pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Log weight
        </h3>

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

        <p className="text-xs text-muted-foreground">
          Tip: weigh yourself at the same time each day, ideally in the morning.
        </p>
      </section>

      {recent.length > 0 ? (
        <section className="border-t border-line pt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent entries
            </h3>
            <Link
              to="/profile/measurements"
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-fg"
            >
              Show all
            </Link>
          </div>

          <div
            data-testid="recent-weight-entries"
            className="mt-2 divide-y divide-line rounded-xl border border-line bg-surface-3/40"
          >
            {recent.map((entry) => (
              <div
                key={entry.date}
                data-testid="recent-weight-entry"
                className="flex items-center justify-between gap-3 px-3 py-2.5"
              >
                <span className="text-xs text-muted-foreground">
                  {formatMeasurementDate(entry.date)}
                </span>
                <span className="text-sm font-medium tabular-nums">
                  {formatWeight(entry.weightKg, units)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <TargetWeightDialog
        open={targetOpen}
        onClose={() => setTargetOpen(false)}
      />
    </div>
  );
}
