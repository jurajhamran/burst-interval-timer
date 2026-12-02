import { useState } from "react";
import { ChevronDown, Ruler, Scale } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { formatHeight } from "../measurements";
import { useProfileStore } from "../store";
import type { Gender, Units, UserProfile } from "../types/types";
import { BodyDetailsCard } from "./BodyDetailsCard";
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
  if (profile.age != null) parts.push(`${profile.age} yrs`);
  return parts.join(" · ");
}

export function BodySection() {
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const units = profile.units;
  const summary = bodySummary(profile, units);
  const hasDetails = summary.length > 0;
  const [detailsOpen, setDetailsOpen] = useState(!hasDetails);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-line p-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-fg">
            <Scale className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold leading-tight">Body</h2>
            <p className="text-xs text-muted-foreground">
              Weight and measurements
            </p>
          </div>
        </div>

        <ToggleGroup
          value={[units]}
          onValueChange={(values) => {
            const next = values[0];
            if (next) updateProfile({ units: next as Units });
          }}
          variant="outline"
          spacing={0}
          aria-label="Units"
          className="shrink-0"
        >
          <ToggleGroupItem
            value="metric"
            aria-label="Metric (kg / cm)"
            className="h-9 px-2.5 text-xs"
          >
            Metric
          </ToggleGroupItem>
          <ToggleGroupItem
            value="imperial"
            aria-label="Imperial (lb / ft)"
            className="h-9 px-2.5 text-xs"
          >
            Imperial
          </ToggleGroupItem>
        </ToggleGroup>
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
                {hasDetails ? summary : "Add height, gender and age"}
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
