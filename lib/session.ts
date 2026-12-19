import "server-only";

import { jwtVerify, SignJWT } from "jose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

// Sessions are a signed token (JWT) in an httpOnly cookie, plus a row in the
// Session table. There are two kinds, each with its own cookie and its own
// "audience" inside the token, so a customer's token can never be used as an
// admin's.
//
// The token names its Session row, and every check looks the row up. Signing
// out deletes the row, so the session ends at once, even if someone copied the
// cookie. Who is signed in is then re-read from the database (see lib/auth.ts
// and lib/customer-auth.ts).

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

export type SessionPayload = { userId: string; issuedAt: number; sessionId: string };

export async function createSession(kind: SessionKind, userId: string, remember: boolean) {
  const { cookie, short, long } = CONFIG[kind];
  const maxAge = remember ? long : short;
  const now = Date.now();

  // Tidy up: sessions past their expiry can go.
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
  const row = await db.session.create({ data: { kind, userId, expiresAt: new Date(now + maxAge * 1000) } });

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setAudience(kind)
    .setJti(row.id)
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

/** Checks the cookie's signature and expiry (no database). */
async function verifyCookie(kind: SessionKind): Promise<SessionPayload | null> {
  const token = (await cookies()).get(CONFIG[kind].cookie)?.value;
  if (!token) return null;
  // Checking the expiry reads the current time, so this must run at request time.
  await io();
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"], audience: kind });
    if (typeof payload.sub !== "string" || typeof payload.iat !== "number" || typeof payload.jti !== "string") return null;
    return { userId: payload.sub, issuedAt: payload.iat, sessionId: payload.jti };
  } catch {
    return null;
  }
}

/** The current session, if its cookie is valid and it hasn't been signed out. */
export async function readSession(kind: SessionKind): Promise<SessionPayload | null> {
  const session = await verifyCookie(kind);
  if (!session) return null;
  const row = await db.session.findUnique({ where: { id: session.sessionId } });
  if (!row || row.kind !== kind || row.userId !== session.userId || row.expiresAt <= new Date()) return null;
  return session;
}

/** Signs out this browser: ends its session on the server and removes the cookie. */
export async function deleteSession(kind: SessionKind) {
  const session = await verifyCookie(kind);
  if (session) await db.session.deleteMany({ where: { id: session.sessionId, kind } });
  (await cookies()).delete(CONFIG[kind].cookie);
}

/** Signs a person out everywhere (e.g. after a password change). */
export async function deleteAllSessions(kind: SessionKind, userId: string) {
  await db.session.deleteMany({ where: { kind, userId } });
}

/** True if a session was created before the password was last changed. */
export function isStale(session: SessionPayload, passwordChangedAt: Date | null) {
  return Boolean(passwordChangedAt && session.issuedAt * 1000 < passwordChangedAt.getTime() - 1000);
}
