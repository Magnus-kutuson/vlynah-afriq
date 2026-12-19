import "server-only";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isStale, readSession } from "@/lib/session";

export type Customer = { id: string; email: string; name: string; hasPassword: boolean; hasGoogle: boolean; emailConfirmed: boolean };

/** The signed-in customer, or null. Re-checked against the database on every call. */
export async function getCustomer(): Promise<Customer | null> {
  const session = await readSession("customer");
  if (!session) return null;
  const c = await db.customer.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, passwordHash: true, googleId: true, passwordChangedAt: true, emailVerifiedAt: true },
  });
  if (!c || isStale(session, c.passwordChangedAt)) return null;
  return {
    id: c.id,
    email: c.email,
    name: c.name,
    hasPassword: Boolean(c.passwordHash),
    hasGoogle: Boolean(c.googleId),
    emailConfirmed: Boolean(c.emailVerifiedAt),
  };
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
  if (typeof value !== "string" || value.length > 300) return fallback;
  // Browsers ignore tabs and line breaks in addresses and treat \ like /, so
  // "/\t/evil.com" would become "//evil.com". Refuse anything with them.
  if (!value.startsWith("/") || /[\x00-\x1f\x7f\\]/.test(value)) return fallback;
  // Then let the URL parser decide: it must stay on this site.
  let url: URL;
  try {
    url = new URL(value, "http://shop.invalid");
  } catch {
    return fallback;
  }
  if (url.origin !== "http://shop.invalid" || url.pathname.startsWith("/admin")) return fallback;
  return url.pathname + url.search;
}
