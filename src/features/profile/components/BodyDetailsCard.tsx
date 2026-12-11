import { useEffect, useRef, useState } from "react";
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
import { useProfileStore } from "../store";
import { BodyDetailsSchema, type Gender } from "../types/types";
import { heightInputsToCm, heightToInputs } from "../measurements";
import { dobInputBounds, getAge, validateDateOfBirth } from "../age";
import { toast } from "@/features/toast/store";

const GENDER_ITEMS: { value: Gender | null; label: string }[] = [
  { value: null, label: "Not set" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export function BodyDetailsCard({
  onSaved,
}: {
  onSaved?: () => void;
}) {
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.updateProfile);

  // Units are a global preference owned by Settings → Measurements. The form
  // converts any in-progress height input when the unit changes, and otherwise
  // follows the saved profile without resetting unsaved edits.
  const units = profile.units;
  const [heightCm, setHeightCm] = useState("");
  const [heightFeet, setHeightFeet] = useState("");
  const [heightInches, setHeightInches] = useState("");
  const [gender, setGender] = useState<Gender | "">(profile.gender ?? "");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [errors, setErrors] = useState<{
    heightCm?: string;
    dateOfBirth?: string;
  }>({});
  const previousUnits = useRef(units);
  const bounds = dobInputBounds();
  const age = getAge(dateOfBirth);

  useEffect(() => {
    const inputs = heightToInputs(profile.heightCm);
    setHeightCm(inputs.cm);
    setHeightFeet(inputs.feet);
    setHeightInches(inputs.inches);
    setGender(profile.gender ?? "");
    setDateOfBirth(profile.dateOfBirth ?? "");
  }, [profile.heightCm, profile.gender, profile.dateOfBirth]);

  useEffect(() => {
    if (previousUnits.current === units) return;
    const currentCm = heightInputsToCm(
      heightCm,
      heightFeet,
      heightInches,
      previousUnits.current,
    );
    const inputs = heightToInputs(
      currentCm !== null && Number.isFinite(currentCm)
        ? currentCm
        : profile.heightCm,
    );
    setHeightCm(inputs.cm);
    setHeightFeet(inputs.feet);
    setHeightInches(inputs.inches);
    previousUnits.current = units;
  }, [units, heightCm, heightFeet, heightInches, profile.heightCm]);

  const handleSave = () => {
    const cm = heightInputsToCm(
      heightCm,
      heightFeet,
      heightInches,
      units,
    );
    const dob = dateOfBirth.trim() === "" ? null : dateOfBirth;
    const parsed = BodyDetailsSchema.safeParse({
      heightCm: cm,
      gender: gender === "" ? null : gender,
      dateOfBirth: dob,
      units,
    });

    const next: { heightCm?: string; dateOfBirth?: string } = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "heightCm") next.heightCm = issue.message;
        if (issue.path[0] === "dateOfBirth") {
          next.dateOfBirth = issue.message;
        }
      }
    }
    if (dob) {
      const dobError = validateDateOfBirth(dob);
      if (dobError) next.dateOfBirth = dobError;
    }

    if (!parsed.success || Object.keys(next).length > 0) {
      setErrors(next);
      toast.error("Check the highlighted fields");
      return;
    }

    setErrors({});
    updateProfile(parsed.data);
    onSaved?.();
    toast.success("Body details updated");
  };

  const ageHint =
    dateOfBirth !== "" && age !== null && age >= 0
      ? `${age} ${age === 1 ? "year" : "years"} old`
      : null;
  const dobDescribedBy =
    [
      errors.dateOfBirth ? "date-of-birth-error" : null,
      ageHint ? "date-of-birth-age" : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="space-y-4">
      <div className="grid w-full grid-cols-1 gap-3 sm:w-1/2">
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

        <Field data-invalid={!!errors.dateOfBirth}>
          <FieldLabel
            htmlFor="profile-dob"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Date of birth
          </FieldLabel>
          <Input
            id="profile-dob"
            type="date"
            min={bounds.min}
            max={bounds.max}
            value={dateOfBirth}
            aria-invalid={!!errors.dateOfBirth}
            aria-describedby={dobDescribedBy}
            onChange={(event) => setDateOfBirth(event.target.value)}
          />
          {ageHint && (
            <p id="date-of-birth-age" className="text-xs text-muted-foreground">
              {ageHint}
            </p>
          )}
          {errors.dateOfBirth && (
            <FieldError id="date-of-birth-error" className="text-xs">
              {errors.dateOfBirth}
            </FieldError>
          )}
        </Field>
      </div>

      <Button
        variant="secondary"
        size="md"
        className="w-full sm:w-auto"
        onClick={handleSave}
      >
        Save body details
      </Button>
    </div>
  );
}
