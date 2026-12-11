import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { toast } from "@/features/toast/store";
import { useProfileStore } from "../store";
import {
  normalizeWeightInput,
  weightForInput,
  weightInputToKg,
} from "../measurements";
import { TargetWeightValueSchema } from "../types/types";

export function TargetWeightDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const units = profile.units;
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setValue(
      profile.targetWeightKg == null
        ? ""
        : String(weightForInput(profile.targetWeightKg, units)),
    );
    setError(null);
  }, [open, profile.targetWeightKg, units]);

  if (!open) return null;

  const handleSave = () => {
    const normalized = normalizeWeightInput(value);
    const numeric = Number(normalized);
    if (normalized === "" || !Number.isFinite(numeric)) {
      setError("Enter a valid target weight");
      return;
    }

    const parsed = TargetWeightValueSchema.safeParse(
      weightInputToKg(numeric, units),
    );
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Enter a valid target weight",
      );
      return;
    }

    updateProfile({ targetWeightKg: parsed.data });
    toast.success("Target weight updated");
    onClose();
  };

  const handleRemove = () => {
    updateProfile({ targetWeightKg: null });
    toast.success("Target weight removed");
    onClose();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="min-w-0">
            <DialogTitle>Target weight</DialogTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Set where you want to get to. Progress follows your weight goal.
            </p>
          </div>
          <DialogClose
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-muted-foreground transition-transform hover:text-fg active:scale-95"
          >
            <X className="size-5" />
          </DialogClose>
        </DialogHeader>

        <div className="py-4">
          <Field data-invalid={!!error}>
            <FieldLabel
              htmlFor="target-weight"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Target ({units === "imperial" ? "lb" : "kg"})
            </FieldLabel>
            <Input
              id="target-weight"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder={units === "imperial" ? "165" : "75"}
              value={value}
              aria-invalid={!!error}
              aria-describedby={error ? "target-weight-error" : undefined}
              onChange={(event) =>
                setValue(normalizeWeightInput(event.target.value))
              }
            />
            {error && (
              <FieldError id="target-weight-error" className="text-xs">
                {error}
              </FieldError>
            )}
          </Field>
        </div>

        <DialogFooter>
          {profile.targetWeightKg != null && (
            <Button
              type="button"
              variant="ghost"
              size="md"
              className="mr-auto"
              onClick={handleRemove}
            >
              Remove
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleSave}
          >
            Save target
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
