import { create } from "zustand";
import type { AuthUser } from "@/features/profile/types/types";
import { AuthUserSchema } from "@/features/profile/types/types";
import { useProfileStore } from "@/features/profile/store";
import { toast } from "@/features/toast/store";
import { getFirebaseClient, isFirebaseConfigured } from "./firebaseClient";

export type AuthStatus =
  | "initializing"
  | "signedOut"
  | "signedIn"
  | "unavailable"
  | "error";

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  signingIn: boolean;
  error: string | null;
}

export const useAuthStore = create<AuthState>(() => ({
  status: "initializing",
  user: null,
  signingIn: false,
  error: null,
}));

function authErrorCode(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : "";
}

function authErrorMessage(error: unknown): string {
  switch (authErrorCode(error)) {
    case "auth/unauthorized-domain":
      return "This domain isn't authorized for Google sign-in. Add it in Firebase Authentication settings.";
    case "auth/operation-not-allowed":
      return "Google sign-in isn't enabled in the Firebase console.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a moment and try again.";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid":
      return "Firebase rejected the API key. Check the VITE_FIREBASE_* values for this project.";
    case "auth/web-storage-unsupported":
      return "This browser blocks the storage Google sign-in needs. Allow cookies or try another browser.";
    case "auth/popup-closed-by-user":
      return "Sign-in was cancelled.";
    case "auth/cancelled-popup-request":
      return "Another sign-in window is already open. Please try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Allow popups for this site and try again.";
    case "auth/operation-not-supported-in-this-environment":
      return "This browser doesn't support Google sign-in.";
    default:
      return "Couldn't sign in with Google. Please try again.";
  }
}

function mapUser(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}): AuthUser | null {
  const result = AuthUserSchema.safeParse({
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
  });
  return result.success ? result.data : null;
}

let started = false;
let signInInFlight = false;

/** Starts Firebase auth once and keeps the auth store in sync. */
export function initAuth(): void {
  if (started) return;
  started = true;

  if (!isFirebaseConfigured) {
    useAuthStore.setState({ status: "unavailable" });
    return;
  }

  void (async () => {
    try {
      const client = await getFirebaseClient();
      if (!client) {
        useAuthStore.setState({ status: "unavailable" });
        return;
      }

      const authModule = await import("firebase/auth");

      authModule.onAuthStateChanged(client.auth, (firebaseUser) => {
        const user = firebaseUser ? mapUser(firebaseUser) : null;
        useAuthStore.setState({
          status: firebaseUser ? "signedIn" : "signedOut",
          user,
          signingIn: false,
          error: null,
        });
        useProfileStore.getState().applyAuthUser(user);
      });
    } catch (error) {
      const message = authErrorMessage(error);
      useAuthStore.setState({ status: "error", error: message });
      toast.error(message);
    }
  })();
}

export async function signInWithGoogle(): Promise<void> {
  if (signInInFlight) return;

  if (!isFirebaseConfigured) {
    toast.error("Cloud sync isn't configured in this build.");
    return;
  }

  signInInFlight = true;
  useAuthStore.setState({ signingIn: true, error: null });
  try {
    const client = await getFirebaseClient();
    if (!client) throw new Error("Firebase is unavailable");

    const { GoogleAuthProvider, signInWithPopup } = await import(
      "firebase/auth"
    );
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    const result = await signInWithPopup(client.auth, provider);

    useAuthStore.setState({ signingIn: false });
    const name =
      result.user.displayName ?? result.user.email ?? "your account";
    toast.success(`Signed in as ${name}`);
  } catch (error) {
    const code = authErrorCode(error);
    const message = authErrorMessage(error);
    useAuthStore.setState({ signingIn: false });

    if (
      code === "auth/popup-closed-by-user" ||
      code === "auth/cancelled-popup-request"
    ) {
      toast.info(message);
      return;
    }

    useAuthStore.setState({ error: message });
    toast.error(message);
  } finally {
    signInInFlight = false;
  }
}

export async function signOut(): Promise<void> {
  try {
    const client = await getFirebaseClient();
    if (!client) return;
    const { signOut: firebaseSignOut } = await import("firebase/auth");
    await firebaseSignOut(client.auth);
    toast.success("Signed out. Your data stays on this device.");
  } catch {
    toast.error("Couldn't sign out. Please try again.");
  }
}
