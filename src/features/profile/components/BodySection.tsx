import { useState } from "react";
import { ChevronDown, Ruler, Scale } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { formatHeight } from "../measurements";
import { getAge } from "../age";
import { useProfileStore } from "../store";
import type { Gender, Units, UserProfile } from "../types/types";
import { BodyDetailsCard } from "./BodyDetailsCard";
import { GoalSelect } from "./GoalSelect";
import { WeightCard } from "./WeightCard";

const GENDER_LABELS: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};

function bodySummary(profile: UserProfile, units: Units): string {
  const parts: string[] = [];
  if (profile.heightCm != null) parts.push(formatHeight(profile.heightCm, units));
  if (profile.gender) parts.push(GENDER_LABELS[profile.gender]);
  const age = getAge(profile.dateOfBirth);
  if (age !== null) parts.push(`${age} yrs`);
  return parts.join(" · ");
}

export function BodySection() {
  const profile = useProfileStore((state) => state.profile);
  const units = profile.units;
  const summary = bodySummary(profile, units);
  const hasDetails = summary.length > 0;
  const [detailsOpen, setDetailsOpen] = useState(!hasDetails);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2.5 border-b border-line p-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-fg">
          <Scale className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold leading-tight">Body</h2>
          <p className="truncate text-xs text-muted-foreground">
            Weight and measurements
          </p>
        </div>
        <div className="ml-auto shrink-0">
          <GoalSelect />
        </div>
      </CardHeader>

      <CardContent>
        <WeightCard />
      </CardContent>

      <div className="border-t border-line">
        <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
          <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-3/40">
            <span className="flex min-w-0 items-center gap-2">
              <Ruler className="size-4 shrink-0 text-muted-foreground" />
              <span className="text-sm font-medium">Body details</span>
              <span className="truncate text-xs text-muted-foreground">
                {hasDetails ? summary : "Add height, gender and date of birth"}
              </span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform data-[panel-open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-4 pb-4">
              <BodyDetailsCard onSaved={() => setDetailsOpen(false)} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </Card>
  );
}
