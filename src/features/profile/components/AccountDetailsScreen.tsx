import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Cloud, CloudOff } from "lucide-react";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signInWithGoogle, useAuthStore } from "@/features/auth/store";
import { isFirebaseConfigured } from "@/features/auth/firebaseClient";
import { useSyncStore } from "@/features/sync/store";
import type { SyncStatus } from "@/features/sync/store";
import { accountName } from "../account";
import { DeleteAccountSection } from "./DeleteAccountSection";
import { ProfileAvatar } from "./ProfileAvatar";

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

export function AccountDetailsScreen() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const signingIn = useAuthStore((state) => state.signingIn);
  const authError = useAuthStore((state) => state.error);
  const syncStatus = useSyncStore((state) => state.status);
  const syncError = useSyncStore((state) => state.error);

  const signedIn = status === "signedIn" && user !== null;
  const configured = isFirebaseConfigured;

  return (
    <PageContainer>
      <PageHeader
        title="Account details"
        left={
          <Link
            to="/profile"
            aria-label="Back to profile"
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-3 hover:text-fg"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
        }
      />

      <div className="space-y-6 pb-6">
        <Card>
          <CardContent className="flex flex-col gap-4 p-4">
            <div className="flex items-start gap-3">
              <ProfileAvatar
                user={user}
                signedIn={signedIn}
                className="size-12"
              />

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold">
                  {signedIn ? accountName(user) : "Local account"}
                </h2>
                {signedIn ? (
                  user.email && (
                    <p className="truncate text-sm text-muted-foreground">
                      {user.email}
                    </p>
                  )
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your workouts and history stay on this device. Sign in to
                    back them up and sync across devices.
                  </p>
                )}
              </div>
            </div>

            {signedIn && (
              <>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <SyncIcon status={syncStatus} />
                  {syncLabel(syncStatus)}
                </p>
                {syncError && (
                  <p className="text-xs text-destructive">{syncError}</p>
                )}
              </>
            )}

            {authError && (
              <p className="text-sm text-destructive">{authError}</p>
            )}

            {!signedIn && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  variant="outline"
                  size="md"
                  className="self-start"
                  disabled={
                    !configured || signingIn || status === "initializing"
                  }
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

        {signedIn && (
          <Card>
            <CardHeader>
              <CardTitle>Danger zone</CardTitle>
              <CardDescription>
                Permanently delete your cloud account and every synced workout,
                history entry, profile detail and weight entry. Data saved on
                this device stays.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DeleteAccountSection />
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
