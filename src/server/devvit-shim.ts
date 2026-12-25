// Local in-memory replacement for @devvit/web/server so Tandem runs standalone in Node.js.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createServer as httpCreateServer } from 'node:http';

export { httpCreateServer as createServer };

export function getServerPort(): number {
  return Number(process.env.PORT || 3000);
}

// ---- Context (Reddit environment stub, overlaid per-request when signed in) ----
export type RequestUser = {
  userId?: string;
  username?: string;
  snoovatar?: string;
};

const userStore = new AsyncLocalStorage<RequestUser>();

export function runWithUser<T>(user: RequestUser | undefined, fn: () => T): T {
  return userStore.run(user ?? {}, fn);
}

export const context: {
  readonly userId?: string | undefined;
  readonly username?: string | undefined;
  readonly snoovatar?: string | undefined;
  loid?: string;
  subredditName?: string;
  postId?: string;
} = {
  get userId() {
    return userStore.getStore()?.userId;
  },
  get username() {
    return userStore.getStore()?.username;
  },
  get snoovatar() {
    return userStore.getStore()?.snoovatar;
  },
  subredditName: 'tandem_local',
  loid: 'local',
};

// ---- Settings (reads from process.env instead of Devvit global settings) ----
export const settings = {
  async get<T = unknown>(key: string): Promise<T | undefined> {
    if (key === 'geminiApiKey') return process.env.GEMINI_API_KEY as T | undefined;
    if (key === 'geminiModel') return process.env.GEMINI_MODEL as T | undefined;
    return process.env[key] as T | undefined;
  },
};

// ---- Reddit API stubs -------------------------------------------------------
export const reddit = {
  async getCurrentUsername(): Promise<string | undefined> {
    return context.username;
  },
  async setUserFlair(_opts: unknown): Promise<void> {
    // No-op outside Reddit.
  },
  async submitComment(_opts: unknown): Promise<{ id: string; distinguish: (pin?: boolean) => Promise<void> }> {
    return { id: `local_c_${Date.now()}`, distinguish: async () => {} };
  },
  async submitCustomPost(_opts: unknown): Promise<{ id: string; permalink: string; sticky: (num?: number) => Promise<void> }> {
    const id = `t3_local_${Date.now()}`;
    return { id, permalink: `/`, sticky: async () => {} };
  },
};

// ---- Realtime (in-memory pub/sub backing SSE endpoint /api/realtime/:ch) ----
type Listener = (payload: string) => void;
const channels = new Map<string, Set<Listener>>();

export function subscribeChannel(channel: string, listener: Listener): () => void {
  let set = channels.get(channel);
  if (!set) {
    set = new Set();
    channels.set(channel, set);
  }
  set.add(listener);
  return () => {
    const current = channels.get(channel);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) channels.delete(channel);
  };
}

export const realtime = {
  async send(channel: string, data: unknown): Promise<void> {
    const listeners = channels.get(channel);
    if (!listeners || listeners.size === 0) return;
    const payload = JSON.stringify(data);
    for (const fn of listeners) {
      try {
        fn(payload);
      } catch {
        // Ignore broken listener
      }
    }
  },
};

// ---- In-memory Redis shim ---------------------------------------------------
type SetOpts = { nx?: boolean; expiration?: Date };
type ZRangeOpts = { by?: 'rank' | 'score'; reverse?: boolean };

const kv = new Map<string, string>();
const hashes = new Map<string, Map<string, string>>();
const zsets = new Map<string, Map<string, number>>();
const expiries = new Map<string, number>();
const versions = new Map<string, number>();

function bumpVersion(key: string) {
  versions.set(key, (versions.get(key) ?? 0) + 1);
}

function purgeIfExpired(key: string): boolean {
  const exp = expiries.get(key);
  if (exp !== undefined && Date.now() >= exp) {
    kv.delete(key);
    hashes.delete(key);
    zsets.delete(key);
    expiries.delete(key);
    bumpVersion(key);
    return true;
  }
  return false;
}

function keyExists(key: string): boolean {
  purgeIfExpired(key);
  return kv.has(key) || hashes.has(key) || zsets.has(key);
}

function deleteKey(key: string): boolean {
  expiries.delete(key);
  const removed = kv.delete(key) || hashes.delete(key) || zsets.delete(key);
  if (removed) bumpVersion(key);
  return removed;
}

function getHash(key: string): Map<string, string> {
  purgeIfExpired(key);
  let h = hashes.get(key);
  if (!h) {
    h = new Map();
    hashes.set(key, h);
  }
  return h;
}

function getZSet(key: string): Map<string, number> {
  purgeIfExpired(key);
  let z = zsets.get(key);
  if (!z) {
    z = new Map();
    zsets.set(key, z);
  }
  return z;
}

function setKey(key: string, value: string, opts?: SetOpts): string | undefined {
  purgeIfExpired(key);
  if (opts?.nx && kv.has(key)) return undefined;
  kv.set(key, String(value));
  if (opts?.expiration instanceof Date) {
    expiries.set(key, opts.expiration.getTime());
  } else {
    expiries.delete(key);
  }
  bumpVersion(key);
  return 'OK';
}

function sortedEntries(key: string, reverse = false): Array<{ member: string; score: number }> {
  purgeIfExpired(key);
  const z = zsets.get(key);
  if (!z) return [];
  const entries = Array.from(z.entries()).map(([member, score]) => ({ member, score }));
  entries.sort((a, b) => (reverse ? b.score - a.score || b.member.localeCompare(a.member) : a.score - b.score || a.member.localeCompare(b.member)));
  return entries;
}

function sliceRange<T>(items: T[], start: number, stop: number): T[] {
  const len = items.length;
  if (len === 0) return [];
  let s = start < 0 ? len + start : start;
  let e = stop < 0 ? len + stop : stop;
  if (s < 0) s = 0;
  if (e >= len) e = len - 1;
  if (s > e || s >= len) return [];
  return items.slice(s, e + 1);
}

export const redis = {
  async get(key: string): Promise<string | undefined> {
    purgeIfExpired(key);
    return kv.get(key);
  },

  async set(key: string, value: string, opts?: SetOpts): Promise<string | undefined> {
    return setKey(key, value, opts);
  },

  async del(...keys: string[]): Promise<number> {
    let count = 0;
    for (const k of keys) {
      if (deleteKey(k)) count++;
    }
    return count;
  },

  async exists(...keys: string[]): Promise<number> {
    let count = 0;
    for (const k of keys) {
      if (keyExists(k)) count++;
    }
    return count;
  },

  async expire(key: string, seconds: number): Promise<void> {
    if (keyExists(key)) {
      expiries.set(key, Date.now() + seconds * 1000);
    }
  },

  async incrBy(key: string, amount: number): Promise<number> {
    purgeIfExpired(key);
    const next = (Number(kv.get(key)) || 0) + amount;
    kv.set(key, String(next));
    bumpVersion(key);
    return next;
  },

  async hGet(key: string, field: string): Promise<string | undefined> {
    purgeIfExpired(key);
    return hashes.get(key)?.get(field);
  },

  async hMGet(key: string, fields: string[]): Promise<Array<string | undefined>> {
    purgeIfExpired(key);
    const h = hashes.get(key);
    return fields.map((f) => h?.get(f));
  },

  async hSet(key: string, fieldValues: Record<string, string>): Promise<number> {
    const h = getHash(key);
    let added = 0;
    for (const [f, v] of Object.entries(fieldValues)) {
      if (!h.has(f)) added++;
      h.set(f, String(v));
    }
    bumpVersion(key);
    return added;
  },

  async hSetNX(key: string, field: string, value: string): Promise<number> {
    const h = getHash(key);
    if (h.has(field)) return 0;
    h.set(field, String(value));
    bumpVersion(key);
    return 1;
  },

  async hDel(key: string, fields: string[]): Promise<number> {
    purgeIfExpired(key);
    const h = hashes.get(key);
    if (!h) return 0;
    let removed = 0;
    for (const f of fields) {
      if (h.delete(f)) removed++;
    }
    if (removed > 0) bumpVersion(key);
    return removed;
  },

  async hGetAll(key: string): Promise<Record<string, string>> {
    purgeIfExpired(key);
    const h = hashes.get(key);
    if (!h) return {};
    return Object.fromEntries(h.entries());
  },

  async hLen(key: string): Promise<number> {
    purgeIfExpired(key);
    return hashes.get(key)?.size ?? 0;
  },

  async hIncrBy(key: string, field: string, amount: number): Promise<number> {
    const h = getHash(key);
    const next = (Number(h.get(field)) || 0) + amount;
    h.set(field, String(next));
    bumpVersion(key);
    return next;
  },

  async zAdd(key: string, ...items: Array<{ member: string; score: number }>): Promise<number> {
    const z = getZSet(key);
    let added = 0;
    for (const item of items) {
      if (!z.has(item.member)) added++;
      z.set(item.member, item.score);
    }
    bumpVersion(key);
    return added;
  },

  async zRange(key: string, start: number, stop: number, opts?: ZRangeOpts): Promise<Array<{ member: string; score: number }>> {
    const entries = sortedEntries(key, Boolean(opts?.reverse));
    if (opts?.by === 'score') {
      const filtered = entries.filter((e) => e.score >= Math.min(start, stop) && e.score <= Math.max(start, stop));
      return filtered;
    }
    return sliceRange(entries, start, stop);
  },

  async zRank(key: string, member: string): Promise<number | undefined> {
    const entries = sortedEntries(key, false);
    const idx = entries.findIndex((e) => e.member === member);
    return idx === -1 ? undefined : idx;
  },

  async zCard(key: string): Promise<number> {
    purgeIfExpired(key);
    return zsets.get(key)?.size ?? 0;
  },

  async zIncrBy(key: string, member: string, amount: number): Promise<number> {
    const z = getZSet(key);
    const next = (z.get(member) ?? 0) + amount;
    z.set(member, next);
    bumpVersion(key);
    return next;
  },

  async zRemRangeByRank(key: string, start: number, stop: number): Promise<number> {
    purgeIfExpired(key);
    const z = zsets.get(key);
    if (!z) return 0;
    const entries = sortedEntries(key, false);
    const toRemove = sliceRange(entries, start, stop);
    for (const e of toRemove) {
      z.delete(e.member);
    }
    if (toRemove.length > 0) bumpVersion(key);
    return toRemove.length;
  },

  async watch(...keys: string[]) {
    const snapshot = new Map<string, number>();
    for (const k of keys) snapshot.set(k, versions.get(k) ?? 0);
    const ops: Array<() => unknown> = [];
    let active = true;

    return {
      async unwatch() {
        active = false;
        ops.length = 0;
      },
      async multi() {
        ops.length = 0;
      },
      async set(key: string, value: string, opts?: SetOpts) {
        ops.push(() => setKey(key, value, opts));
      },
      async exec(): Promise<unknown[] | null> {
        if (!active) return null;
        active = false;
        for (const [k, v] of snapshot.entries()) {
          if ((versions.get(k) ?? 0) !== v) {
            return [];
          }
        }
        return ops.map((fn) => fn());
      },
    };
  },
};
