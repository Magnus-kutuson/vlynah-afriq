import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

// "Continue with Google" using Google's standard OpenID Connect sign-in.
// Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env (from Google Cloud
// Console → APIs & Services → Credentials → OAuth client ID, type "Web").
// The redirect URI to register there is: <site>/auth/google/callback

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export function isGoogleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function config() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Google sign-in is not set up (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).");
  return { clientId, clientSecret };
}

export function redirectUri(origin: string) {
  // In production this always comes from SITE_URL, never the request's Host header.
  const base = process.env.SITE_URL ?? (process.env.NODE_ENV === "production" ? null : origin);
  if (!base) throw new Error("SITE_URL isn't set.");
  return `${base.replace(/\/$/, "")}/auth/google/callback`;
}

/** Random values kept in a short-lived cookie to check Google's reply belongs to this browser. */
export function createGoogleRequest() {
  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { state, nonce, verifier, challenge };
}

export function googleAuthUrl(origin: string, r: { state: string; nonce: string; challenge: string }) {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: config().clientId,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state: r.state,
    nonce: r.nonce,
    code_challenge: r.challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

export type GoogleProfile = { sub: string; email: string; emailVerified: boolean; name: string };

/** Swaps Google's one-time code for the person's verified profile. */
export async function exchangeGoogleCode(origin: string, code: string, verifier: string, nonce: string): Promise<GoogleProfile> {
  const { clientId, clientSecret } = config();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri(origin),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  const body = (await res.json()) as { id_token?: string };
  if (!body.id_token) throw new Error("Google did not return an ID token");

  // Check the token really comes from Google, is for this site, and is for this sign-in attempt.
  const { payload } = await jwtVerify(body.id_token, GOOGLE_KEYS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: clientId,
  });
  if (payload.nonce !== nonce) throw new Error("Google sign-in nonce mismatch");
  if (typeof payload.sub !== "string" || typeof payload.email !== "string") throw new Error("Google profile incomplete");

  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === "string" ? payload.name : "",
  };
}
