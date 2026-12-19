"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNext } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { createSession, deleteSession } from "@/lib/session";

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

async function siteOrigin() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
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

  const customer = await db.customer.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  const now = new Date();

  if (customer?.lockedUntil && customer.lockedUntil > now) {
    const minutes = Math.ceil((customer.lockedUntil.getTime() - now.getTime()) / 60000);
    return { status: "error", message: `Too many wrong tries. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.` };
  }

  // Google-only accounts have no password: compare against a dummy so timing is the same.
  const valid = await bcrypt.compare(parsed.data.password, customer?.passwordHash ?? (await getDummyHash()));

  if (!customer || !customer.passwordHash || !valid) {
    if (customer && !customer.passwordHash) {
      return { status: "error", message: "This account uses Google. Please use “Continue with Google”." };
    }
    if (customer) {
      const attempts = customer.failedAttempts + 1;
      const lock = attempts >= MAX_ATTEMPTS;
      await db.customer.update({
        where: { id: customer.id },
        data: { failedAttempts: lock ? 0 : attempts, lockedUntil: lock ? new Date(now.getTime() + LOCK_MINUTES * 60000) : null },
      });
      if (lock) return { status: "error", message: `Too many wrong tries. Please wait ${LOCK_MINUTES} minutes and try again.` };
    }
    return { status: "error", message: WRONG_LOGIN };
  }

  await db.customer.update({ where: { id: customer.id }, data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: now } });
  await createSession("customer", customer.id, parsed.data.remember === "on");
  redirect(safeNext(parsed.data.next));
}

export async function customerLogout() {
  await deleteSession("customer");
  redirect("/");
}

// ─── Password reset ─────────────────────────────────────────────────────────

const RESET_SENT = "If there's an account with that email, a reset link is on its way. It works for 30 minutes.";

export async function requestCustomerReset(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const parsed = z.email().max(200).safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address." };

  const customer = await db.customer.findUnique({ where: { email: parsed.data.toLowerCase() } });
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

  const record = await db.customerResetToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { status: "error", message: "This reset link has expired or was already used. Please ask for a new one." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await db.$transaction([
    db.customerResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    db.customer.update({
      where: { id: record.customerId },
      // Clicking the emailed link also proves they own the email.
      data: { passwordHash, failedAttempts: 0, lockedUntil: null, passwordChangedAt: new Date(), emailVerifiedAt: new Date() },
    }),
  ]);
  return { status: "done", message: "Your password has been changed. You can now sign in." };
}
