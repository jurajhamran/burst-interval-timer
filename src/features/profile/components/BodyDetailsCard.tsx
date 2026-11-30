import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { useProfileStore } from "../store";
import {
  BodyDetailsSchema,
  type Gender,
  type Units,
} from "../types/types";
import { heightInputsToCm, heightToInputs } from "../measurements";
import { toast } from "@/features/toast/store";

const GENDER_ITEMS: { value: Gender | null; label: string }[] = [
  { value: null, label: "Not set" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export function BodyDetailsCard() {
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.updateProfile);

  // Units are a global preference: toggling them updates the store so the
  // weight card converts immediately. The saved body details are synced back
  // into the form below, without resetting unsaved edits on a units change.
  const units = profile.units;
  const [heightCm, setHeightCm] = useState("");
  const [heightFeet, setHeightFeet] = useState("");
  const [heightInches, setHeightInches] = useState("");
  const [gender, setGender] = useState<Gender | "">(profile.gender ?? "");
  const [age, setAge] = useState("");
  const [errors, setErrors] = useState<{ heightCm?: string; age?: string }>(
    {},
  );

  useEffect(() => {
    const inputs = heightToInputs(profile.heightCm);
    setHeightCm(inputs.cm);
    setHeightFeet(inputs.feet);
    setHeightInches(inputs.inches);
    setGender(profile.gender ?? "");
    setAge(profile.age === null || profile.age === undefined ? "" : String(profile.age));
  }, [profile.heightCm, profile.gender, profile.age]);

  const changeUnits = (next: Units) => {
    if (next === units) return;
    const currentCm = heightInputsToCm(
      heightCm,
      heightFeet,
      heightInches,
      units,
    );
    const inputs = heightToInputs(
      currentCm !== null && Number.isFinite(currentCm)
        ? currentCm
        : profile.heightCm,
    );
    setHeightCm(inputs.cm);
    setHeightFeet(inputs.feet);
    setHeightInches(inputs.inches);
    updateProfile({ units: next });
  };

  const handleSave = () => {
    const cm = heightInputsToCm(
      heightCm,
      heightFeet,
      heightInches,
      units,
    );
    const parsed = BodyDetailsSchema.safeParse({
      heightCm: cm,
      gender: gender === "" ? null : gender,
      age: age.trim() === "" ? null : Number(age),
      units,
    });

    if (!parsed.success) {
      const next: { heightCm?: string; age?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "heightCm") next.heightCm = issue.message;
        if (issue.path[0] === "age") next.age = issue.message;
      }
      setErrors(next);
      toast.error("Check the highlighted fields");
      return;
    }

    setErrors({});
    updateProfile(parsed.data);
    toast.success("Body details updated");
  };

  return (
    <section className="rounded-2xl border border-line bg-surface-2 p-4">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Body details</h2>
          <p className="text-xs text-muted-foreground">
            Optional — helps personalize your profile.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <Field>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Units
          </span>
          <ToggleGroup
            value={[units]}
            onValueChange={(values) => {
              const next = values[0];
              if (next) changeUnits(next as Units);
            }}
            variant="outline"
            spacing={0}
            className="w-full"
          >
            <ToggleGroupItem value="metric" className="h-9 flex-1">
              Metric (kg / cm)
            </ToggleGroupItem>
            <ToggleGroupItem value="imperial" className="h-9 flex-1">
              Imperial (lb / ft)
            </ToggleGroupItem>
          </ToggleGroup>
        </Field>

        <Field data-invalid={!!errors.heightCm}>
          <FieldLabel
            htmlFor={units === "metric" ? "height-cm" : "height-ft"}
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Height
          </FieldLabel>
          {units === "metric" ? (
            <div className="flex items-center gap-2">
              <Input
                id="height-cm"
                type="number"
                inputMode="decimal"
                min={50}
                max={250}
                step="0.1"
                placeholder="175"
                value={heightCm}
                aria-invalid={!!errors.heightCm}
                aria-describedby={errors.heightCm ? "height-error" : undefined}
                onChange={(event) => setHeightCm(event.target.value)}
              />
              <span className="text-sm text-muted-foreground">cm</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                id="height-ft"
                type="number"
                inputMode="numeric"
                min={1}
                max={8}
                placeholder="5"
                aria-label="Height feet"
                aria-invalid={!!errors.heightCm}
                aria-describedby={errors.heightCm ? "height-error" : undefined}
                value={heightFeet}
                onChange={(event) => setHeightFeet(event.target.value)}
              />
              <span className="text-sm text-muted-foreground">ft</span>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                max={11}
                step="0.1"
                placeholder="9"
                aria-label="Height inches"
                aria-invalid={!!errors.heightCm}
                aria-describedby={errors.heightCm ? "height-error" : undefined}
                value={heightInches}
                onChange={(event) => setHeightInches(event.target.value)}
              />
              <span className="text-sm text-muted-foreground">in</span>
            </div>
          )}
          {errors.heightCm && (
            <FieldError id="height-error" className="text-xs">
              {errors.heightCm}
            </FieldError>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel
              htmlFor="profile-gender"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Gender
            </FieldLabel>
            <Select
              items={GENDER_ITEMS}
              value={gender === "" ? null : gender}
              onValueChange={(value) => setGender(value ?? "")}
            >
              <SelectTrigger id="profile-gender" className="h-9 w-full">
                <SelectValue placeholder="Not set" />
              </SelectTrigger>
              <SelectContent>
                {GENDER_ITEMS.map((option) => (
                  <SelectItem
                    key={option.value ?? "unset"}
                    value={option.value}
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field data-invalid={!!errors.age}>
            <FieldLabel
              htmlFor="profile-age"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Age
            </FieldLabel>
            <Input
              id="profile-age"
              type="number"
              inputMode="numeric"
              min={13}
              max={120}
              placeholder="30"
              value={age}
              aria-invalid={!!errors.age}
              aria-describedby={errors.age ? "age-error" : undefined}
              onChange={(event) => setAge(event.target.value)}
            />
            {errors.age && (
              <FieldError id="age-error" className="text-xs">
                {errors.age}
              </FieldError>
            )}
          </Field>
        </div>

        <Button variant="secondary" size="md" className="w-full" onClick={handleSave}>
          Save body details
        </Button>
      </div>
    </section>
  );
}
