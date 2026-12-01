import { AlertTriangle, Cloud, CloudOff, LogOut, UserRound } from "lucide-react";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuthStore, signInWithGoogle, signOut } from "@/features/auth/store";
import { isFirebaseConfigured } from "@/features/auth/firebaseClient";
import { useSyncStore } from "@/features/sync/store";
import type { SyncStatus } from "@/features/sync/store";
import { DeleteAccountSection } from "./DeleteAccountSection";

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

export function ProfileHero() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const signingIn = useAuthStore((state) => state.signingIn);
  const authError = useAuthStore((state) => state.error);
  const syncStatus = useSyncStore((state) => state.status);
  const syncError = useSyncStore((state) => state.error);

  const signedIn = status === "signedIn" && user !== null;
  const configured = isFirebaseConfigured;

  return (
    <Card className="relative">
      <span
        aria-hidden
        className="absolute inset-y-4 left-0 w-1 rounded-r-full bg-brand"
      />
      <CardContent className="flex flex-col gap-4 p-4 pl-5">
        <div className="flex items-start gap-3">
          <Avatar size="lg" className="size-12">
            {signedIn && user.photoURL ? (
              <AvatarImage src={user.photoURL} alt="" />
            ) : null}
            <AvatarFallback>
              {signedIn ? (
                initials(user.displayName, user.email)
              ) : (
                <UserRound className="size-5" />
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
              <Badge
                variant="outline"
                className={
                  signedIn
                    ? "border-rest/40 bg-rest/10 text-fg"
                    : "border-brand/50 bg-brand/15 text-fg"
                }
              >
                {signedIn ? "Google" : "Local"}
              </Badge>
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

          {signedIn && (
            <Button
              variant="ghost"
              size="sm"
              aria-label="Sign out"
              className="shrink-0 text-muted-foreground"
              onClick={() => {
                void signOut();
              }}
            >
              <LogOut className="size-4" />
              Sign out
            </Button>
          )}
        </div>

        {authError && (
          <p className="text-sm text-destructive">{authError}</p>
        )}

        {signedIn && <DeleteAccountSection />}

        {!signedIn && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              size="md"
              className="self-start"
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
              <p className="text-xs text-muted-foreground">
                Cloud sync isn't configured in this build.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
