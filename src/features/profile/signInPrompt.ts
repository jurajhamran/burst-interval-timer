export const SIGN_IN_PROMPT_KEY = "tabata-signin-prompt-at";
export const SIGN_IN_PROMPT_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

export function shouldShowSignInPrompt({
  now,
  lastPromptAt,
  signedIn,
  configured,
  hasData,
  path,
}: {
  now: number;
  lastPromptAt: number | null;
  signedIn: boolean;
  configured: boolean;
  hasData: boolean;
  path: string;
}): boolean {
  if (
    !configured ||
    signedIn ||
    !hasData ||
    path === "/profile" ||
    path.startsWith("/profile/")
  ) {
    return false;
  }
  if (lastPromptAt === null) return true;
  return now - lastPromptAt >= SIGN_IN_PROMPT_INTERVAL_MS;
}

export function readLastPromptAt(): number | null {
  try {
    const raw = localStorage.getItem(SIGN_IN_PROMPT_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function markPromptShown(now: number = Date.now()): void {
  try {
    localStorage.setItem(SIGN_IN_PROMPT_KEY, String(now));
  } catch {
    // Storage can be unavailable in private browsing; the prompt is optional.
  }
}
