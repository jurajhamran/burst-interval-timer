import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useAuthStore } from "@/features/auth/store";
import { isFirebaseConfigured } from "@/features/auth/firebaseClient";
import { useHistoryStore } from "@/features/history/store";
import { useWorkoutsStore } from "@/features/workouts/store";
import { toast } from "@/features/toast/store";
import {
  markPromptShown,
  readLastPromptAt,
  shouldShowSignInPrompt,
} from "../signInPrompt";

/** Nudges signed-out users to back up their data, at most once a week. */
export function useSignInPrompt(): void {
  const status = useAuthStore((state) => state.status);
  const workouts = useWorkoutsStore((state) => state.workouts);
  const entries = useHistoryStore((state) => state.entries);
  const path = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();
  const shownRef = useRef(false);

  useEffect(() => {
    if (shownRef.current) return;
    if (status !== "signedOut") return;

    const now = Date.now();
    const shouldShow = shouldShowSignInPrompt({
      now,
      lastPromptAt: readLastPromptAt(),
      signedIn: false,
      configured: isFirebaseConfigured,
      hasData: workouts.length > 0 || entries.length > 0,
      path,
    });
    if (!shouldShow) return;

    shownRef.current = true;
    const timer = setTimeout(() => {
      markPromptShown(Date.now());
      toast.info(
        "Back up your workouts and history — sign in with Google.",
        {
          duration: 6000,
          action: {
            label: "Sign in",
            onClick: () => {
              void navigate({ to: "/profile" });
            },
          },
        },
      );
    }, 2500);

    return () => clearTimeout(timer);
  }, [status, workouts.length, entries.length, path, navigate]);
}
