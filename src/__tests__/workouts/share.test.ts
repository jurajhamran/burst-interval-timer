import { describe, expect, it } from "vitest";
import {
  SHARE_LIMITS,
  SHARE_VERSION,
  buildShareUrl,
  decodeWorkout,
  encodeWorkout,
} from "@/features/workouts/share";
import type { Workout } from "@/features/workouts/types/types";
import { makeWorkout } from "../factories";

function requireToken(workout: Workout): string {
  const token = encodeWorkout(workout);
  if (!token) throw new Error("expected the workout to be shareable");
  return token;
}

function encodeRawPayload(payload: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function validPayload() {
  return {
    v: SHARE_VERSION,
    n: "Test",
    r: 2,
    p: [false, 5],
    rr: [false, 30],
    s: false,
    i: [
      ["w", "Work", 20],
      ["r", 10],
    ],
  };
}

describe("workout sharing", () => {
  it("round-trips a workout", () => {
    const workout = makeWorkout({
      name: "HIIT 🚀",
      rounds: 3,
      items: [
        { id: "a", type: "work", label: "  Plank 🧘  ", duration: 40 },
        { id: "b", type: "rest", label: "Rest", duration: 15 },
      ],
      prepare: { enabled: true, duration: 10 },
      roundRest: { enabled: true, duration: 30 },
      skipLastRest: true,
    });

    const decoded = decodeWorkout(requireToken(workout));

    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe("HIIT 🚀");
    expect(decoded?.rounds).toBe(3);
    expect(decoded?.items.map((item) => [item.type, item.label, item.duration]))
      .toEqual([
        ["work", "Plank 🧘", 40],
        ["rest", "Rest", 15],
      ]);
    expect(decoded?.prepare).toEqual({ enabled: true, duration: 10 });
    expect(decoded?.roundRest).toEqual({ enabled: true, duration: 30 });
    expect(decoded?.skipLastRest).toBe(true);
    expect(decoded?.updatedAt).toBeUndefined();
  });

  it("mints fresh ids instead of trusting the sender", () => {
    const workout = makeWorkout();
    const decoded = decodeWorkout(requireToken(workout));

    expect(decoded?.id).not.toBe(workout.id);
    expect(decoded?.items[0].id).not.toBe(workout.items[0].id);
    expect(decoded?.items[1].id).not.toBe(workout.items[1].id);
  });

  it("produces a URL-safe, deterministic token", () => {
    const workout = makeWorkout();
    const token = requireToken(workout);

    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token).not.toContain("=");
    expect(encodeURIComponent(token)).toBe(token);

    const withDifferentIds = makeWorkout({ id: "another", updatedAt: 12345 });
    expect(requireToken(withDifferentIds)).toBe(token);
  });

  it("builds a link to the import route", () => {
    expect(buildShareUrl("https://burst.test", "/", "abc123")).toBe(
      "https://burst.test/#/import?d=abc123",
    );
    expect(
      buildShareUrl("http://localhost:4173", "/index.html", "abc123"),
    ).toBe("http://localhost:4173/index.html#/import?d=abc123");
  });

  it("rejects empty, malformed and oversized tokens", () => {
    expect(decodeWorkout("")).toBeNull();
    expect(decodeWorkout("not a token !!!")).toBeNull();
    expect(decodeWorkout("AAAA")).toBeNull();
    expect(decodeWorkout("A".repeat(SHARE_LIMITS.maxTokenLength + 1))).toBeNull();
  });

  it("rejects a payload from another share version", () => {
    const payload = { ...validPayload(), v: SHARE_VERSION + 1 };
    expect(decodeWorkout(encodeRawPayload(payload))).toBeNull();
  });

  it("rejects payloads that would fail the workout schema", () => {
    expect(
      decodeWorkout(encodeRawPayload({ ...validPayload(), i: [] })),
    ).toBeNull();
    expect(
      decodeWorkout(
        encodeRawPayload({
          ...validPayload(),
          i: [["w", "Work", 4]],
        }),
      ),
    ).toBeNull();
    expect(
      decodeWorkout(encodeRawPayload({ ...validPayload(), n: "x".repeat(51) })),
    ).toBeNull();
  });

  it("caps the number of items", () => {
    const tooMany = {
      ...validPayload(),
      i: Array.from({ length: SHARE_LIMITS.maxItems + 1 }, () => ["r", 10]),
    };
    expect(decodeWorkout(encodeRawPayload(tooMany))).toBeNull();

    const workout = makeWorkout({
      items: Array.from({ length: SHARE_LIMITS.maxItems + 1 }, (_, index) => ({
        id: `item-${index}`,
        type: "rest" as const,
        label: "Rest",
        duration: 10,
      })),
    });
    expect(encodeWorkout(workout)).toBeNull();
  });
});
