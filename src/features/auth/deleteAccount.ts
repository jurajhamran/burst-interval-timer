import { getFirebaseClient } from "./firebaseClient";
import { startSync, stopSync } from "@/features/sync/engine";
import { deleteAllUserData } from "@/features/sync/firestore";

/**
 * Deletes the signed-in user's Firestore data and then the Firebase Auth
 * account. The Google popup runs first, from the user's click, so sensitive
 * auth operations always have a fresh credential. Local device data is
 * intentionally left untouched. If deletion fails after the cloud data was
 * removed, sync restarts so the local copy is restored to Firestore.
 */
export async function deleteAccount(): Promise<void> {
  const client = await getFirebaseClient();
  if (!client) throw new Error("Firebase is unavailable");

  const user = client.auth.currentUser;
  if (!user) throw new Error("No signed-in account");

  const { GoogleAuthProvider, deleteUser, reauthenticateWithPopup } =
    await import("firebase/auth");

  const provider = new GoogleAuthProvider();
  const fresh = await reauthenticateWithPopup(user, provider);
  const uid = fresh.user.uid;

  await stopSync();

  try {
    await deleteAllUserData(client.db, uid);
  } catch (error) {
    void startSync(uid);
    throw error;
  }

  try {
    await deleteUser(fresh.user);
  } catch (error) {
    void startSync(uid);
    throw error;
  }
}
