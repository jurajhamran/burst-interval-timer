import { z } from "zod";

/**
 * A deletion that must outlive the deleted document. Without it, a device that
 * was offline while the item was deleted would merge its stale copy back into
 * the cloud on its next sign-in.
 */
export const TombstoneKindSchema = z.enum([
  "workout",
  "history",
  "measurement",
]);
export type TombstoneKind = z.infer<typeof TombstoneKindSchema>;

export const TombstoneSchema = z.object({
  kind: TombstoneKindSchema,
  id: z.string().min(1),
  deletedAt: z.number().int().nonnegative(),
});
export type Tombstone = z.infer<typeof TombstoneSchema>;

export type TombstoneKey = Pick<Tombstone, "kind" | "id">;

/** Long enough to cover a device that has been offline for months. */
export const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
export const MAX_TOMBSTONES = 2000;

export function tombstoneKey(tombstone: TombstoneKey): string {
  return `${tombstone.kind}:${tombstone.id}`;
}

export function tombstoneDocId(tombstone: TombstoneKey): string {
  return tombstoneKey(tombstone);
}

export function parseTombstoneDocId(docId: string): TombstoneKey | null {
  const separator = docId.indexOf(":");
  if (separator <= 0 || separator === docId.length - 1) return null;
  const kind = docId.slice(0, separator);
  const id = docId.slice(separator + 1);
  const result = TombstoneKindSchema.safeParse(kind);
  if (!result.success) return null;
  return { kind: result.data, id };
}

export function normalizeTombstone(raw: unknown): Tombstone | null {
  const result = TombstoneSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/**
 * Keeps the newest deletion per item and drops tombstones old enough that every
 * device has had a reasonable chance to see them.
 */
export function pruneTombstones(
  tombstones: Tombstone[],
  now: number = Date.now(),
): Tombstone[] {
  const cutoff = now - TOMBSTONE_TTL_MS;
  const byKey = new Map<string, Tombstone>();

  for (const tombstone of tombstones) {
    if (tombstone.deletedAt < cutoff) continue;
    const key = tombstoneKey(tombstone);
    const existing = byKey.get(key);
    if (!existing || tombstone.deletedAt > existing.deletedAt) {
      byKey.set(key, tombstone);
    }
  }

  let result = [...byKey.values()];
  if (result.length > MAX_TOMBSTONES) {
    result = result
      .sort((a, b) => b.deletedAt - a.deletedAt)
      .slice(0, MAX_TOMBSTONES);
  }
  return result.sort((a, b) => tombstoneKey(a).localeCompare(tombstoneKey(b)));
}

/** Union of two tombstone lists, keeping the newest deletion per item. */
export function mergeTombstones(
  local: Tombstone[],
  remote: Tombstone[],
  now: number = Date.now(),
): Tombstone[] {
  return pruneTombstones([...local, ...remote], now);
}

export interface TombstoneDiff {
  added: Tombstone[];
  updated: Tombstone[];
  removed: Tombstone[];
}

export function diffTombstones(
  previous: Tombstone[],
  next: Tombstone[],
): TombstoneDiff {
  const previousByKey = new Map(
    previous.map((tombstone) => [tombstoneKey(tombstone), tombstone]),
  );
  const nextKeys = new Set(next.map(tombstoneKey));
  const added: Tombstone[] = [];
  const updated: Tombstone[] = [];

  for (const tombstone of next) {
    const old = previousByKey.get(tombstoneKey(tombstone));
    if (!old) added.push(tombstone);
    else if (old.deletedAt !== tombstone.deletedAt) updated.push(tombstone);
  }

  return {
    added,
    updated,
    removed: previous.filter(
      (tombstone) => !nextKeys.has(tombstoneKey(tombstone)),
    ),
  };
}

/**
 * Drops items whose deletion happened at or after the item's own timestamp.
 * An item edited after its deletion is kept and the tombstone is discarded.
 */
export function resolveTombstones<T>(
  items: T[],
  tombstones: Tombstone[],
  kind: TombstoneKind,
  getId: (item: T) => string,
  getTimestamp: (item: T) => number,
): { items: T[]; tombstones: Tombstone[] } {
  const relevant = new Map<string, Tombstone>();
  for (const tombstone of tombstones) {
    if (tombstone.kind === kind) relevant.set(tombstone.id, tombstone);
  }

  const beaten = new Set<string>();
  const kept: T[] = [];
  for (const item of items) {
    const tombstone = relevant.get(getId(item));
    if (!tombstone) {
      kept.push(item);
    } else if (getTimestamp(item) > tombstone.deletedAt) {
      beaten.add(tombstone.id);
      kept.push(item);
    }
  }

  return {
    items: kept,
    tombstones: tombstones.filter(
      (tombstone) =>
        !(tombstone.kind === kind && beaten.has(tombstone.id)),
    ),
  };
}
