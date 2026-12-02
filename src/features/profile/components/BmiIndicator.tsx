import { cn } from "@/lib/utils";
import type { BmiCategory, BmiSummary } from "../measurements";

const CATEGORY_STYLES: Record<
  BmiCategory,
  { pill: string; dot: string }
> = {
  underweight: {
    pill: "border-break/25 bg-break/10 text-break",
    dot: "bg-break",
  },
  healthy: {
    pill: "border-rest/25 bg-rest/10 text-rest",
    dot: "bg-rest",
  },
  overweight: {
    pill: "border-prepare/25 bg-prepare/10 text-prepare",
    dot: "bg-prepare",
  },
  obese: {
    pill: "border-work/25 bg-work/10 text-work",
    dot: "bg-work",
  },
};

export function BmiIndicator({ summary }: { summary: BmiSummary | null }) {
  if (!summary) return null;

  const styles = CATEGORY_STYLES[summary.category];

  return (
    <div data-testid="bmi-indicator" className="text-right">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        BMI
      </p>
      <p className="mt-1 text-3xl font-bold leading-none tabular-nums">
        {summary.value.toFixed(1)}
      </p>
      <span
        className={cn(
          "mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
          styles.pill,
        )}
      >
        <span
          className={cn("size-1.5 rounded-full", styles.dot)}
          aria-hidden
        />
        {summary.label}
      </span>
    </div>
  );
}
