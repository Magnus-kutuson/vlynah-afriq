import "server-only";

import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

// Admin sessions are a signed token (JWT) in an httpOnly cookie.
// The token only says *which* admin is signed in; every check re-reads the
// admin from the database (see lib/auth.ts).

const COOKIE = "vlynah_admin";
const SHORT = 60 * 60 * 12; // 12 hours
const LONG = 60 * 60 * 24 * 14; // 14 days ("Keep me signed in")

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set in .env (at least 32 characters).");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = { adminId: string; issuedAt: number };

export async function createSession(adminId: string, remember: boolean) {
  const maxAge = remember ? LONG : SHORT;
  const token = await new SignJWT({ adminId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(secretKey());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function readSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.adminId !== "string" || typeof payload.iat !== "number") return null;
    return { adminId: payload.adminId, issuedAt: payload.iat };
  } catch {
    return null;
  }
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE);
}
