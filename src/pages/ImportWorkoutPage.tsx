import { useMemo } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ImportWorkoutScreen } from "@/features/workouts/components/ImportWorkoutScreen";
import { decodeWorkout } from "@/features/workouts/share";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function ImportWorkoutPage() {
  useDocumentTitle("Import workout");
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { d?: string };
  const workout = useMemo(
    () =>
      typeof search.d === "string" && search.d ? decodeWorkout(search.d) : null,
    [search.d],
  );

  return (
    <ImportWorkoutScreen
      workout={workout}
      onCancel={() => navigate({ to: "/", replace: true })}
      onImported={() => navigate({ to: "/", replace: true })}
    />
  );
}
