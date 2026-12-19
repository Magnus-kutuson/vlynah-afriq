import "server-only";

import { headers } from "next/headers";

// Limits how often something can be tried (sign-ins, sign-ups, reset emails,
// orders, uploads) so a script can't hammer the site.
//
// Counts are kept in the server's memory: fine for a shop running on one
// server. They reset when the server restarts, which only ever loosens limits
// for a moment. If the shop is ever spread over several servers, move this to
// a shared store (e.g. Redis or a database table).

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

let lastSweep = Date.now();
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
}

export type Limit = { max: number; windowMinutes: number };

/** Counts one try. Returns how many minutes to wait if over the limit, else null. */
export function hit(key: string, { max, windowMinutes }: Limit): number | null {
  const now = Date.now();
  sweep(now);
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMinutes * 60_000 };
    buckets.set(key, b);
  }
  b.count++;
  return b.count > max ? Math.max(1, Math.ceil((b.resetAt - now) / 60_000)) : null;
}

/** How many tries are on record for a key right now (without counting a new one). */
export function count(key: string): number {
  const b = buckets.get(key);
  return b && b.resetAt > Date.now() ? b.count : 0;
}

export function clear(key: string) {
  buckets.delete(key);
}

/**
 * The visitor's IP address, as reported by the hosting proxy. A visitor
 * talking to the server directly could fake this header, so every limit that
 * matters also has a second limit keyed on the account or email.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || h.get("x-real-ip") || "unknown").slice(0, 64);
}

export function waitMessage(minutes: number) {
  return `Too many tries. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
}
