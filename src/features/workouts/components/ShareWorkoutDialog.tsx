import { Copy, Share2, X } from "lucide-react";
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
import { toast } from "@/features/toast/store";
import { buildShareUrl, encodeWorkout } from "../share";
import type { Workout } from "../types/types";

export function ShareWorkoutDialog({
  workout,
  open,
  onClose,
}: {
  workout: Workout | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!open || !workout) return null;

  const token = encodeWorkout(workout);
  const url = token
    ? buildShareUrl(window.location.origin, window.location.pathname, token)
    : null;
  const canNativeShare = typeof navigator.share === "function";

  const copyLink = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link — select it manually");
    }
  };

  const nativeShare = async () => {
    if (!url) return;
    try {
      await navigator.share({
        title: `${workout.name} · Burst`,
        text: "Try this workout in Burst.",
        url,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Couldn't open the share sheet");
    }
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
            <DialogTitle>Share workout</DialogTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Anyone with this link can add it. No account needed.
            </p>
          </div>
          <DialogClose
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-muted-foreground transition-transform hover:text-fg active:scale-95"
          >
            <X className="size-5" />
          </DialogClose>
        </DialogHeader>

        <div className="space-y-3 py-4">
          <p className="truncate font-semibold">{workout.name}</p>
          {url ? (
            <Input
              readOnly
              value={url}
              aria-label="Share link"
              data-testid="share-link"
              onFocus={(event) => event.currentTarget.select()}
              onClick={(event) => event.currentTarget.select()}
              className="text-xs"
            />
          ) : (
            <p role="alert" className="text-sm text-work">
              This workout is too large to share as a link.
            </p>
          )}
        </div>

        <DialogFooter>
          {canNativeShare && url && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => void nativeShare()}
            >
              <Share2 className="size-4" aria-hidden />
              Share…
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={!url}
            onClick={() => void copyLink()}
          >
            <Copy className="size-4" aria-hidden />
            Copy link
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
