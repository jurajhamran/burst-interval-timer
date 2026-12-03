import { Link } from "@tanstack/react-router";
import { ChevronRight, LogOut } from "lucide-react";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuthStore, signInWithGoogle, signOut } from "@/features/auth/store";
import { isFirebaseConfigured } from "@/features/auth/firebaseClient";
import { accountName } from "../account";
import { ProfileAvatar } from "./ProfileAvatar";

export function ProfileHero() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const signingIn = useAuthStore((state) => state.signingIn);
  const authError = useAuthStore((state) => state.error);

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
          <ProfileAvatar user={user} signedIn={signedIn} className="size-12" />

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold">
              {signedIn ? accountName(user) : "Local account"}
            </h2>
            {!signedIn && (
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

      {signedIn && (
        <Link
          to="/profile/details"
          className="flex items-center justify-between border-t border-line px-4 py-3 text-sm font-medium transition-colors hover:bg-surface-3/40"
        >
          <span>Account details</span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </Link>
      )}
    </Card>
  );
}
