import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  SIGN_IN_PROMPT_INTERVAL_MS,
  SIGN_IN_PROMPT_KEY,
  markPromptShown,
  readLastPromptAt,
  shouldShowSignInPrompt,
} from "@/features/profile/signInPrompt";

const base = {
  now: 10_000_000_000,
  lastPromptAt: null as number | null,
  signedIn: false,
  configured: true,
  hasData: true,
  path: "/",
};

describe("shouldShowSignInPrompt", () => {
  it("prompts eligible local users", () => {
    expect(shouldShowSignInPrompt(base)).toBe(true);
  });

  it("never prompts without cloud config or data", () => {
    expect(shouldShowSignInPrompt({ ...base, configured: false })).toBe(false);
    expect(shouldShowSignInPrompt({ ...base, hasData: false })).toBe(false);
  });

  it("never prompts signed-in users or on profile pages", () => {
    expect(shouldShowSignInPrompt({ ...base, signedIn: true })).toBe(false);
    expect(shouldShowSignInPrompt({ ...base, path: "/profile" })).toBe(false);
    expect(
      shouldShowSignInPrompt({ ...base, path: "/profile/measurements" }),
    ).toBe(false);
  });

  it("waits a week between prompts", () => {
    const lastPromptAt = base.now - SIGN_IN_PROMPT_INTERVAL_MS + 1;
    expect(shouldShowSignInPrompt({ ...base, lastPromptAt })).toBe(false);
    expect(
      shouldShowSignInPrompt({
        ...base,
        lastPromptAt: base.now - SIGN_IN_PROMPT_INTERVAL_MS,
      }),
    ).toBe(true);
  });
});

describe("prompt timestamp storage", () => {
  let storage: Map<string, string>;

  beforeEach(() => {
    storage = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("round-trips the last prompt time", () => {
    expect(readLastPromptAt()).toBeNull();
    markPromptShown(12345);
    expect(storage.get(SIGN_IN_PROMPT_KEY)).toBe("12345");
    expect(readLastPromptAt()).toBe(12345);
  });

  it("ignores invalid stored values", () => {
    storage.set(SIGN_IN_PROMPT_KEY, "not-a-number");
    expect(readLastPromptAt()).toBeNull();
    storage.set(SIGN_IN_PROMPT_KEY, "-5");
    expect(readLastPromptAt()).toBeNull();
  });

  it("survives unavailable storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });

    expect(readLastPromptAt()).toBeNull();
    expect(() => markPromptShown(1)).not.toThrow();
  });
});
