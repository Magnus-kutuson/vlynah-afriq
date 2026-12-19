import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { safeNext } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { exchangeGoogleCode } from "@/lib/google";
import { createSession } from "@/lib/session";

const GOOGLE_COOKIE = "vlynah_google";

const pendingSchema = z.object({
  state: z.string().min(20),
  nonce: z.string().min(20),
  verifier: z.string().min(43),
  next: z.string(),
});

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Google sends the shopper back here after they choose an account.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const store = await cookies();
  const raw = store.get(GOOGLE_COOKIE)?.value;
  store.delete({ name: GOOGLE_COOKIE, path: "/auth/google" });

  const fail = (reason: string): never => redirect(`/login?error=${reason}`);

  let pending: z.infer<typeof pendingSchema>;
  try {
    pending = pendingSchema.parse(JSON.parse(raw ?? ""));
  } catch {
    return fail("google-expired");
  }

  // They pressed "Cancel" on Google's page.
  if (params.get("error")) return fail("google-cancelled");

  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state || !same(state, pending.state)) return fail("google-expired");

  let profile;
  try {
    profile = await exchangeGoogleCode(request.nextUrl.origin, code, pending.verifier, pending.nonce);
  } catch (e) {
    console.error("Google sign-in failed:", e);
    return fail("google-failed");
  }
  if (!profile.emailVerified) return fail("google-unverified");

  const now = new Date();
  let customer = await db.customer.findUnique({ where: { googleId: profile.sub } });

  if (!customer) {
    const byEmail = await db.customer.findUnique({ where: { email: profile.email } });
    if (byEmail) {
      // Link Google to the existing account with the same email.
      // If that account's email was never confirmed, someone else may have
      // signed up with this person's email, so their password is removed.
      const unconfirmed = !byEmail.emailVerifiedAt && byEmail.passwordHash;
      customer = await db.customer.update({
        where: { id: byEmail.id },
        data: {
          googleId: profile.sub,
          emailVerifiedAt: now,
          ...(unconfirmed ? { passwordHash: null, passwordChangedAt: now } : {}),
          ...(byEmail.name ? {} : { name: profile.name }),
        },
      });
    } else {
      customer = await db.customer.create({
        data: { email: profile.email, name: profile.name, googleId: profile.sub, emailVerifiedAt: now },
      });
    }
  }

  await db.customer.update({ where: { id: customer.id }, data: { lastLoginAt: now, failedAttempts: 0, lockedUntil: null } });
  await createSession("customer", customer.id, true);
  redirect(safeNext(pending.next));
}
