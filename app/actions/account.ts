"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCustomer, safeNext } from "@/lib/customer-auth";
import { sendEmailCheck } from "@/lib/email-check";
import { db } from "@/lib/db";
import { emailServiceReady, sendEmail, siteUrl } from "@/lib/email";
import { clear, clientIp, count, hit, waitMessage } from "@/lib/rate-limit";
import { createSession, deleteAllSessions, deleteSession } from "@/lib/session";

// Customer accounts: sign up, sign in, sign out and password reset.
// Admin sign-in lives in app/actions/auth.ts and is completely separate.

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const RESET_MINUTES = 30;
const WRONG_LOGIN = "That email and password don't match.";

export type AccountState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string> }
  | { status: "done"; message: string };

let dummyHash: string | null = null;
async function getDummyHash() {
  dummyHash ??= await bcrypt.hash(randomBytes(16).toString("hex"), 12);
  return dummyHash;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Links in emails always use SITE_URL, never the request's Host header (which can be faked).
async function siteOrigin() {
  return siteUrl();
}

const password = z.string().min(10, "Use at least 10 characters.").max(200);

// ─── Sign up ────────────────────────────────────────────────────────────────

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(80),
  email: z.email("Please enter a valid email address.").max(200),
  password,
  next: z.string().optional(),
});

export async function signUp(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }
  const email = parsed.data.email.toLowerCase();

  const wait = hit(`signup-ip:${await clientIp()}`, { max: 5, windowMinutes: 60 });
  if (wait) return { status: "error", message: waitMessage(wait) };

  const existing = await db.customer.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  if (existing) {
    // An account made with Google has no password yet: point them to Google.
    return {
      status: "error",
      message: existing.passwordHash
        ? "There's already an account with this email. Please sign in instead."
        : "This email is already linked to Google. Please use “Continue with Google”.",
    };
  }

  const customer = await db.customer.create({
    data: { email, name: parsed.data.name, passwordHash: await bcrypt.hash(parsed.data.password, 12), lastLoginAt: new Date() },
  });
  // They can look around straight away; ordering waits until they click the emailed link.
  await sendEmailCheck(customer);
  await createSession("customer", customer.id, true);
  redirect(safeNext(parsed.data.next));
}

// ─── Sign in / out ──────────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
  remember: z.literal("on").optional(),
  next: z.string().optional(),
});

export async function customerLogin(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Please enter your email and password." };

  const email = parsed.data.email.toLowerCase();

  // Per connection and per email; the per-email lock works the same for emails
  // with no account, so it doesn't reveal who shops here. Counted before the
  // slow password check so many tries sent at once can't slip extra guesses in.
  const ipWait = hit(`login-ip:${await clientIp()}`, { max: 30, windowMinutes: LOCK_MINUTES });
  if (ipWait) return { status: "error", message: waitMessage(ipWait) };
  const failKey = `login-fail:${email}`;
  if (count(failKey) >= MAX_ATTEMPTS) {
    return { status: "error", message: `${waitMessage(LOCK_MINUTES)} Or use “Forgot password” to get back in now.` };
  }
  hit(failKey, { max: MAX_ATTEMPTS, windowMinutes: LOCK_MINUTES });

  const customer = await db.customer.findUnique({ where: { email } });
  const now = new Date();
  // Google-only accounts have no password: compare against a dummy so timing is the same,
  // and give the same answer, so the form doesn't reveal the account exists.
  const valid = await bcrypt.compare(parsed.data.password, customer?.passwordHash ?? (await getDummyHash()));
  if (!customer || !customer.passwordHash || !valid) return { status: "error", message: WRONG_LOGIN };

  clear(failKey);

  await db.customer.update({ where: { id: customer.id }, data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: now } });
  await createSession("customer", customer.id, parsed.data.remember === "on");
  redirect(safeNext(parsed.data.next));
}

export async function customerLogout() {
  await deleteSession("customer");
  redirect("/");
}

// ─── Email check ────────────────────────────────────────────────────────────

/** "Send the link again" at checkout. */
export async function resendEmailCheck(): Promise<AccountState> {
  const customer = await getCustomer();
  if (!customer) return { status: "error", message: "Please sign in again." };
  if (customer.emailConfirmed) return { status: "done", message: "Your email is already confirmed. Reload the page to continue." };
  const wait = hit(`email-check:${customer.id}`, { max: 3, windowMinutes: 60 });
  if (wait) return { status: "error", message: waitMessage(wait) };
  await sendEmailCheck(customer);
  if (!emailServiceReady()) {
    // Development without an email service: say so, rather than claim it was sent.
    return { status: "done", message: "No email service is set up yet, so the link was printed in the terminal running the site instead." };
  }
  return { status: "done", message: `Sent. Check ${customer.email} (and the spam folder).` };
}

// ─── Password reset ─────────────────────────────────────────────────────────

const RESET_SENT = "If there's an account with that email, a reset link is on its way. It works for 30 minutes.";

export async function requestCustomerReset(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const parsed = z.email().max(200).safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address." };

  // Stops the form being used to flood an inbox (or use up the email allowance).
  const email = parsed.data.toLowerCase();
  const wait = hit(`reset-ip:${await clientIp()}`, { max: 5, windowMinutes: 15 }) ?? hit(`reset:${email}`, { max: 3, windowMinutes: 60 });
  if (wait) return { status: "error", message: waitMessage(wait) };

  const customer = await db.customer.findUnique({ where: { email } });
  if (customer) {
    await db.customerResetToken.deleteMany({ where: { customerId: customer.id, usedAt: null } });
    const token = randomBytes(32).toString("base64url");
    await db.customerResetToken.create({
      data: { customerId: customer.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60000) },
    });
    try {
      await sendEmail({
        to: customer.email,
        subject: "Reset your Vlynah Afriq Wears password",
        text: `Use this link to set a ${customer.passwordHash ? "new " : ""}password. It works for ${RESET_MINUTES} minutes.\n\n${await siteOrigin()}/reset-password?token=${token}\n\nIf you didn't ask for this, you can ignore this email.`,
      });
    } catch (e) {
      console.error("Password reset email failed:", e);
    }
  }
  // Same answer either way, so the form doesn't reveal who has an account.
  return { status: "done", message: RESET_SENT };
}

const resetSchema = z
  .object({ token: z.string().min(20).max(200), password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match.", path: ["confirm"] });

export async function resetCustomerPassword(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check the form." };

  const expired = { status: "error", message: "This reset link has expired or was already used. Please ask for a new one." } as const;
  const record = await db.customerResetToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) return expired;

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  // Marks the link used only if it still isn't, so the same link can't be used twice at once.
  const used = await db.$transaction(async (tx) => {
    const claim = await tx.customerResetToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claim.count === 0) return false;
    await tx.customer.update({
      where: { id: record.customerId },
      // Clicking the emailed link also proves they own the email.
      data: { passwordHash, failedAttempts: 0, lockedUntil: null, passwordChangedAt: new Date(), emailVerifiedAt: new Date() },
    });
    return true;
  });
  if (!used) return expired;
  // A new password signs them out on every device.
  await deleteAllSessions("customer", record.customerId);
  const customer = await db.customer.findUnique({ where: { id: record.customerId }, select: { email: true } });
  if (customer) clear(`login-fail:${customer.email}`);
  return { status: "done", message: "Your password has been changed. You can now sign in." };
}
