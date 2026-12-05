// Small helpers over Devvit Redis: JSON values and safe read-modify-write.
import { redis } from '@devvit/web/server';

export async function getJSON<T>(key: string): Promise<T | undefined> {
  const raw = await redis.get(key);
  if (raw === undefined || raw === null) return undefined;
  try { return JSON.parse(raw) as T; } catch { return undefined; }
}

export async function setJSON(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
  await redis.set(key, JSON.stringify(value), ttlSeconds ? { expiration: new Date(Date.now() + ttlSeconds * 1000) } : undefined);
}

export class Conflict extends Error {}

/**
 * Read a JSON value, change it, and write it back only if nobody else wrote it in between
 * (Redis WATCH/MULTI). Retries on a clash, so two players answering at the same moment both count.
 * `change` returns the new value, or `undefined` to leave it untouched. Returns what was written (or read).
 */
export async function mutateJSON<T>(
  key: string,
  change: (current: T | undefined) => T | undefined | Promise<T | undefined>,
  ttlSeconds?: number,
): Promise<{ value: T | undefined; changed: boolean }> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const tx = await redis.watch(key);
    const current = await getJSON<T>(key);
    const next = await change(current === undefined ? undefined : structuredClone(current));
    if (next === undefined) {
      await tx.unwatch().catch(() => {});
      return { value: current, changed: false };
    }
    try {
      await tx.multi();
      await tx.set(key, JSON.stringify(next), ttlSeconds ? { expiration: new Date(Date.now() + ttlSeconds * 1000) } : undefined);
      const result = await tx.exec();
      if (Array.isArray(result) && result.length > 0) return { value: next, changed: true };
    } catch {
      // Someone else wrote first: try again with their version.
    }
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * (attempt + 1)));
  }
  throw new Conflict('The table is busy. Please try again.');
}
