import { useEffect } from "react";
import { startSync, stopSync } from "@/features/sync/engine";
import { initAuth, useAuthStore } from "./store";

/** Boots auth and keeps the Firestore sync engine aligned with the session. */
export function useAuthListener(): void {
  const status = useAuthStore((state) => state.status);
  const uid = useAuthStore((state) => state.user?.uid ?? null);

  useEffect(() => {
    initAuth();
  }, []);

  useEffect(() => {
    if (status === "signedIn" && uid) {
      void startSync(uid);
    } else if (
      status === "signedOut" ||
      status === "unavailable" ||
      status === "error"
    ) {
      void stopSync();
    }
  }, [status, uid]);
}
