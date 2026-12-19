import "server-only";

import { jwtVerify, SignJWT } from "jose";
import { io } from "next/cache";
import { cookies } from "next/headers";

// Sessions are a signed token (JWT) in an httpOnly cookie. There are two kinds,
// each with its own cookie and its own "audience" inside the token, so a
// customer's token can never be used as an admin's.
// The token only says *who* is signed in; every check re-reads them from the
// database (see lib/auth.ts and lib/customer-auth.ts).

export type SessionKind = "admin" | "customer";

const CONFIG: Record<SessionKind, { cookie: string; short: number; long: number }> = {
  admin: { cookie: "vlynah_admin", short: 60 * 60 * 12, long: 60 * 60 * 24 * 14 }, // 12 h / 14 days
  customer: { cookie: "vlynah_customer", short: 60 * 60 * 24, long: 60 * 60 * 24 * 30 }, // 1 day / 30 days
};

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set in .env (at least 32 characters).");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = { userId: string; issuedAt: number };

export async function createSession(kind: SessionKind, userId: string, remember: boolean) {
  const { cookie, short, long } = CONFIG[kind];
  const maxAge = remember ? long : short;
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setAudience(kind)
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(secretKey());

  (await cookies()).set(cookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function readSession(kind: SessionKind): Promise<SessionPayload | null> {
  const token = (await cookies()).get(CONFIG[kind].cookie)?.value;
  if (!token) return null;
  // Checking the expiry reads the current time, so this must run at request time.
  await io();
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"], audience: kind });
    if (typeof payload.sub !== "string" || typeof payload.iat !== "number") return null;
    return { userId: payload.sub, issuedAt: payload.iat };
  } catch {
    return null;
  }
}

export async function deleteSession(kind: SessionKind) {
  (await cookies()).delete(CONFIG[kind].cookie);
}

/** True if a session was created before the password was last changed. */
export function isStale(session: SessionPayload, passwordChangedAt: Date | null) {
  return Boolean(passwordChangedAt && session.issuedAt * 1000 < passwordChangedAt.getTime() - 1000);
}
