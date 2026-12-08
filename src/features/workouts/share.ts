import type { SessionItem, Workout } from "./types/types";
import {
  DEFAULT_PREPARE,
  DEFAULT_ROUND_REST,
  DEFAULT_SKIP_LAST_REST,
  WorkoutSchema,
} from "./types/types";

/**
 * Shared workouts travel in the URL fragment, so the payload stays on the
 * device and never touches a server. The encoding is intentionally small and
 * canonical (no ids, no timestamps), which also makes it usable as a content
 * fingerprint when deciding whether a shared workout is already in the library.
 */
export const SHARE_VERSION = 1;

export const SHARE_LIMITS = {
  /** Reject absurd links before decoding; the real cap is the URL length. */
  maxTokenLength: 12_000,
  /** Guard against crafted payloads that would freeze the import screen. */
  maxItems: 200,
} as const;

type SharedItem = ["w", string, number] | ["r", number];

interface SharedPayload {
  v: number;
  n: string;
  r: number;
  p: [boolean, number];
  rr: [boolean, number];
  s: boolean;
  i: SharedItem[];
}

const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(token: string): Uint8Array | null {
  const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

function isConfigPair(value: unknown): value is [boolean, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === "boolean" &&
    typeof value[1] === "number"
  );
}

function isSharedPayload(value: unknown): value is SharedPayload {
  if (typeof value !== "object" || value === null) return false;
  const payload = value as Record<string, unknown>;
  return (
    payload.v === SHARE_VERSION &&
    typeof payload.n === "string" &&
    typeof payload.r === "number" &&
    typeof payload.s === "boolean" &&
    isConfigPair(payload.p) &&
    isConfigPair(payload.rr) &&
    Array.isArray(payload.i) &&
    payload.i.length > 0 &&
    payload.i.length <= SHARE_LIMITS.maxItems
  );
}

function parseItem(raw: unknown, newId: () => string): SessionItem | null {
  if (!Array.isArray(raw)) return null;
  const [type] = raw;

  if (type === "r") {
    if (raw.length !== 2) return null;
    const duration = raw[1];
    if (typeof duration !== "number") return null;
    return { id: newId(), type: "rest", label: "Rest", duration };
  }

  if (type === "w") {
    if (raw.length !== 3) return null;
    const [, label, duration] = raw;
    if (typeof label !== "string" || typeof duration !== "number") return null;
    return { id: newId(), type: "work", label, duration };
  }

  return null;
}

/**
 * Turns a workout into a URL-safe token. Returns `null` when the workout is too
 * large to be carried by a link, so callers can show a clear message instead of
 * producing a link that cannot be imported.
 */
export function encodeWorkout(workout: Workout): string | null {
  if (workout.items.length > SHARE_LIMITS.maxItems) return null;

  const prepare = workout.prepare ?? DEFAULT_PREPARE;
  const roundRest = workout.roundRest ?? DEFAULT_ROUND_REST;
  const skipLastRest = workout.skipLastRest ?? DEFAULT_SKIP_LAST_REST;

  const payload: SharedPayload = {
    v: SHARE_VERSION,
    n: workout.name,
    r: workout.rounds,
    p: [prepare.enabled, prepare.duration],
    rr: [roundRest.enabled, roundRest.duration],
    s: skipLastRest,
    i: workout.items.map(
      (item): SharedItem =>
        item.type === "rest"
          ? ["r", item.duration]
          : ["w", item.label, item.duration],
    ),
  };

  const token = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  return token.length > SHARE_LIMITS.maxTokenLength ? null : token;
}

/**
 * Decodes a shared token into a fresh workout. Ids are always minted locally
 * and the payload is re-validated through `WorkoutSchema`, so a crafted link
 * can only produce a workout the rest of the app already accepts.
 */
export function decodeWorkout(
  token: string,
  newId: () => string = () => crypto.randomUUID(),
): Workout | null {
  if (!token || token.length > SHARE_LIMITS.maxTokenLength) return null;
  if (!BASE64URL_PATTERN.test(token)) return null;

  const bytes = base64UrlToBytes(token);
  if (!bytes) return null;

  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }

  if (!isSharedPayload(value)) return null;

  const items: SessionItem[] = [];
  for (const raw of value.i) {
    const item = parseItem(raw, newId);
    if (!item) return null;
    items.push(item);
  }

  const parsed = WorkoutSchema.safeParse({
    id: newId(),
    name: value.n,
    rounds: value.r,
    items,
    prepare: { enabled: value.p[0], duration: value.p[1] },
    roundRest: { enabled: value.rr[0], duration: value.rr[1] },
    skipLastRest: value.s,
  });

  return parsed.success ? parsed.data : null;
}

export function buildShareUrl(
  origin: string,
  pathname: string,
  token: string,
): string {
  return `${origin}${pathname}#/import?d=${token}`;
}
