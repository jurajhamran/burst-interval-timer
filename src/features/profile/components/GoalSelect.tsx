import { Target } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WEIGHT_GOAL_OPTIONS } from "../goal";
import { useProfileStore } from "../store";

export function GoalSelect() {
  const goal = useProfileStore((state) => state.profile.goal ?? null);
  const updateProfile = useProfileStore((state) => state.updateProfile);

  return (
    <Select
      items={WEIGHT_GOAL_OPTIONS}
      value={goal}
      onValueChange={(value) => {
        if (value) updateProfile({ goal: value });
      }}
    >
      <SelectTrigger
        size="sm"
        aria-label="Goal"
        className="max-w-36 rounded-full border-line bg-surface-3/60 px-2.5 text-xs"
      >
        <Target className="size-3.5 text-muted-foreground" aria-hidden />
        <SelectValue placeholder="Set goal" />
      </SelectTrigger>
      <SelectContent align="end" className="w-60">
        {WEIGHT_GOAL_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <span className="flex flex-col gap-0.5 py-0.5">
              <span>{option.label}</span>
              <span className="text-xs opacity-70">{option.hint}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
