export const DELETE_ACCOUNT_CONFIRMATION = "delete everything";

export function isDeleteConfirmationValid(value: string): boolean {
  return value.trim().toLowerCase() === DELETE_ACCOUNT_CONFIRMATION;
}

function errorCode(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : "";
}

export function accountDeletionErrorMessage(error: unknown): string {
  switch (errorCode(error)) {
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a moment and try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the confirmation popup. Allow popups and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Account deletion was cancelled.";
    case "auth/user-mismatch":
      return "Sign in with the same Google account you use in Burst.";
    case "auth/requires-recent-login":
      return "Please sign in again, then retry deleting your account.";
    case "permission-denied":
    case "firestore/permission-denied":
      return "Couldn't delete your cloud data. Sign out and back in, then try again.";
    default:
      return "Couldn't delete your account. Please try again.";
  }
}
