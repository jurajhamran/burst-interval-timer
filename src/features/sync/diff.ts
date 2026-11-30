export interface EntityDiff<T> {
  added: T[];
  updated: T[];
  removed: string[];
}

export function diffById<T extends { id: string }>(
  previous: T[],
  next: T[],
): EntityDiff<T> {
  const previousById = new Map(previous.map((item) => [item.id, item]));
  const nextIds = new Set(next.map((item) => item.id));
  const added: T[] = [];
  const updated: T[] = [];

  for (const item of next) {
    const old = previousById.get(item.id);
    if (!old) {
      added.push(item);
    } else if (JSON.stringify(old) !== JSON.stringify(item)) {
      updated.push(item);
    }
  }

  const removed = previous
    .filter((item) => !nextIds.has(item.id))
    .map((item) => item.id);

  return { added, updated, removed };
}

export function diffByDate<T extends { date: string }>(
  previous: T[],
  next: T[],
): EntityDiff<T> {
  const previousByDate = new Map(previous.map((item) => [item.date, item]));
  const nextDates = new Set(next.map((item) => item.date));
  const added: T[] = [];
  const updated: T[] = [];

  for (const item of next) {
    const old = previousByDate.get(item.date);
    if (!old) {
      added.push(item);
    } else if (JSON.stringify(old) !== JSON.stringify(item)) {
      updated.push(item);
    }
  }

  const removed = previous
    .filter((item) => !nextDates.has(item.date))
    .map((item) => item.date);

  return { added, updated, removed };
}
