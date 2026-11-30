import { LogOut, UserRound, Cloud, CloudOff, AlertTriangle } from "lucide-react";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/Button";
import { useAuthStore, signInWithGoogle, signOut } from "@/features/auth/store";
import { isFirebaseConfigured } from "@/features/auth/firebaseClient";
import { useSyncStore } from "@/features/sync/store";
import type { SyncStatus } from "@/features/sync/store";

function initials(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.trim() || "";
  if (!source) return "?";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function syncLabel(status: SyncStatus): string {
  switch (status) {
    case "syncing":
      return "Syncing…";
    case "synced":
      return "Synced";
    case "offline":
      return "Offline — changes will sync later";
    case "error":
      return "Sync error";
    case "unavailable":
      return "Cloud sync unavailable";
    default:
      return "Waiting to sync";
  }
}

function SyncIcon({ status }: { status: SyncStatus }) {
  if (status === "error") return <AlertTriangle className="size-3.5" />;
  if (status === "offline" || status === "unavailable") {
    return <CloudOff className="size-3.5" />;
  }
  return <Cloud className="size-3.5" />;
}

export function AccountCard() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const signingIn = useAuthStore((state) => state.signingIn);
  const authError = useAuthStore((state) => state.error);
  const syncStatus = useSyncStore((state) => state.status);
  const syncError = useSyncStore((state) => state.error);

  const signedIn = status === "signedIn" && user !== null;
  const configured = isFirebaseConfigured;

  return (
    <section className="rounded-2xl border border-line bg-surface-2 p-4">
      <div className="flex items-start gap-4">
        <Avatar size="lg" className="size-14">
          {signedIn && user.photoURL ? (
            <AvatarImage src={user.photoURL} alt="" />
          ) : null}
          <AvatarFallback>
            {signedIn ? (
              initials(user.displayName, user.email)
            ) : (
              <UserRound className="size-6" />
            )}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-bold">
              {signedIn
                ? (user.displayName ?? "Google account")
                : "Local account"}
            </h2>
            <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
              {signedIn ? "Google" : "Local"}
            </span>
          </div>

          {signedIn ? (
            <>
              {user.email && (
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              )}
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <SyncIcon status={syncStatus} />
                {syncLabel(syncStatus)}
              </p>
              {syncError && (
                <p className="mt-1 text-xs text-destructive">{syncError}</p>
              )}
            </>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              Your workouts and history stay on this device. Sign in to back
              them up and sync across devices.
            </p>
          )}
        </div>
      </div>

      {authError && (
        <p className="mt-3 text-sm text-destructive">{authError}</p>
      )}

      <div className="mt-4">
        {signedIn ? (
          <Button
            variant="secondary"
            size="md"
            className="w-full"
            onClick={() => {
              void signOut();
            }}
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        ) : (
          <>
            <Button
              variant="primary"
              size="md"
              className="w-full"
              disabled={!configured || signingIn || status === "initializing"}
              onClick={() => {
                void signInWithGoogle();
              }}
            >
              <GoogleIcon className="size-4" />
              {signingIn
                ? "Signing in…"
                : status === "initializing"
                  ? "Checking sign-in…"
                  : "Sign in with Google"}
            </Button>
            {!configured && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Cloud sync isn't configured in this build.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
