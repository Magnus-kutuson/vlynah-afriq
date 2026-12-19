import "server-only";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isStale, readSession } from "@/lib/session";

export type Customer = { id: string; email: string; name: string; hasPassword: boolean; hasGoogle: boolean };

/** The signed-in customer, or null. Re-checked against the database on every call. */
export async function getCustomer(): Promise<Customer | null> {
  const session = await readSession("customer");
  if (!session) return null;
  const c = await db.customer.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, passwordHash: true, googleId: true, passwordChangedAt: true },
  });
  if (!c || isStale(session, c.passwordChangedAt)) return null;
  return { id: c.id, email: c.email, name: c.name, hasPassword: Boolean(c.passwordHash), hasGoogle: Boolean(c.googleId) };
}

/** For account pages and actions: sends visitors who aren't signed in to the sign-in page. */
export async function requireCustomer(next = "/account"): Promise<Customer> {
  const customer = await getCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return customer;
}

/**
 * Only allows a path on this site as the place to go after signing in
 * (so a link can't send someone to another website).
 */
export function safeNext(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/admin")) return fallback;
  return value.slice(0, 300);
}
