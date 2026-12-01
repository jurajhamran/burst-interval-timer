import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteAccount } from "@/features/auth/deleteAccount";
import {
  DELETE_ACCOUNT_CONFIRMATION,
  accountDeletionErrorMessage,
  isDeleteConfirmationValid,
} from "@/features/auth/deleteAccountConfirmation";
import { toast } from "@/features/toast/store";

export function DeleteAccountSection() {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canDelete = isDeleteConfirmationValid(confirmation) && !deleting;

  const close = () => {
    if (deleting) return;
    setOpen(false);
    setConfirmation("");
    setError(null);
  };

  const handleDelete = async () => {
    if (!isDeleteConfirmationValid(confirmation) || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
      setOpen(false);
      setConfirmation("");
      toast.success("Account deleted. Your local data stays on this device.");
    } catch (deleteError) {
      setError(accountDeletionErrorMessage(deleteError));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="flex justify-end border-t border-line pt-3">
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
        >
          <Trash2 className="size-4" aria-hidden />
          Delete account
        </Button>
      </div>

      <AlertDialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) setOpen(true);
          else close();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your Burst account and every workout,
              history entry, profile detail and weight entry stored in the
              cloud. Your Google account is not affected. Data saved on this
              device stays. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <label
              htmlFor="delete-account-confirmation"
              className="block text-sm text-muted-foreground"
            >
              Type{" "}
              <span className="font-semibold text-fg">
                {DELETE_ACCOUNT_CONFIRMATION}
              </span>{" "}
              to confirm. You&apos;ll be asked to sign in with Google again.
            </label>
            <Input
              id="delete-account-confirmation"
              name="delete-account-confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={deleting}
              autoFocus
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={!canDelete}
              onClick={() => {
                void handleDelete();
              }}
            >
              {deleting ? "Deleting…" : "Delete everything"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
