"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendEmail, siteUrl } from "@/lib/email";
import { clear, clientIp, count, hit, waitMessage } from "@/lib/rate-limit";
import { createSession, deleteAllSessions, deleteSession } from "@/lib/session";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const RESET_MINUTES = 30;
const GENERIC_LOGIN_ERROR = "That email and password don't match.";

// A real bcrypt hash of a random value, compared against when the email is
// unknown so a wrong email takes as long as a wrong password.
let dummyHash: string | null = null;
async function getDummyHash() {
  dummyHash ??= await bcrypt.hash(randomBytes(16).toString("hex"), 12);
  return dummyHash;
}

export type AuthState = { status: "idle" } | { status: "error"; message: string } | { status: "done"; message: string };

const loginSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
  remember: z.literal("on").optional(),
});

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Please enter your email and password." };
  const email = parsed.data.email.toLowerCase();

  // Two limits: per connection (stops one machine trying many accounts) and per
  // email (stops many machines guessing one account). The per-email lock works
  // the same for made-up emails, so it doesn't reveal which ones are admins.
  // It's checked and counted before the slow password check, so sending many
  // tries at once can't slip extra guesses through.
  const ipWait = hit(`admin-login-ip:${await clientIp()}`, { max: 30, windowMinutes: LOCK_MINUTES });
  if (ipWait) return { status: "error", message: waitMessage(ipWait) };
  const failKey = `admin-login-fail:${email}`;
  if (count(failKey) >= MAX_ATTEMPTS) {
    return { status: "error", message: `${waitMessage(LOCK_MINUTES)} Or use “Forgot password” to get back in now.` };
  }
  hit(failKey, { max: MAX_ATTEMPTS, windowMinutes: LOCK_MINUTES });

  const admin = await db.adminUser.findUnique({ where: { email } });
  const now = new Date();
  const valid = await bcrypt.compare(parsed.data.password, admin?.passwordHash ?? (await getDummyHash()));
  if (!admin || !valid) return { status: "error", message: GENERIC_LOGIN_ERROR };

  clear(failKey);

  await db.adminUser.update({
    where: { id: admin.id },
    data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: now },
  });
  await createSession("admin", admin.id, parsed.data.remember === "on");
  redirect("/admin");
}

export async function logout() {
  await deleteSession("admin");
  redirect("/admin/login");
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

const RESET_SENT = "If that email belongs to an admin account, a reset link is on its way. It works for 30 minutes.";

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = z.email().max(200).safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address." };

  // Stops the form being used to flood an inbox (or use up the email allowance).
  const email = parsed.data.toLowerCase();
  const wait = hit(`admin-reset-ip:${await clientIp()}`, { max: 5, windowMinutes: 15 }) ?? hit(`admin-reset:${email}`, { max: 3, windowMinutes: 60 });
  if (wait) return { status: "error", message: waitMessage(wait) };

  const admin = await db.adminUser.findUnique({ where: { email } });
  if (admin) {
    // Only one live link at a time.
    await db.passwordResetToken.deleteMany({ where: { adminId: admin.id, usedAt: null } });
    const token = randomBytes(32).toString("base64url");
    await db.passwordResetToken.create({
      data: {
        adminId: admin.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_MINUTES * 60000),
      },
    });

    const origin = siteUrl();
    try {
      await sendEmail({
        to: admin.email,
        subject: "Reset your Vlynah Afriq Wears admin password",
        text: `Use this link to set a new password. It works for ${RESET_MINUTES} minutes.\n\n${origin}/admin/reset-password?token=${token}\n\nIf you didn't ask for this, you can ignore this email.`,
      });
    } catch (e) {
      console.error("Password reset email failed:", e);
    }
  }
  // Same answer either way, so the form doesn't reveal which emails are admins.
  return { status: "done", message: RESET_SENT };
}

const resetSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: z.string().min(10, "Use at least 10 characters.").max(200),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match.", path: ["confirm"] });

export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check the form." };

  const expired = { status: "error", message: "This reset link has expired or was already used. Please ask for a new one." } as const;
  const record = await db.passwordResetToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) return expired;

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  // Marks the link used only if it still isn't, so the same link can't be used twice at once.
  const used = await db.$transaction(async (tx) => {
    const claim = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claim.count === 0) return false;
    await tx.adminUser.update({
      where: { id: record.adminId },
      data: { passwordHash, failedAttempts: 0, lockedUntil: null, passwordChangedAt: new Date() },
    });
    return true;
  });
  if (!used) return expired;
  // A new password signs them out on every device.
  await deleteAllSessions("admin", record.adminId);
  const admin = await db.adminUser.findUnique({ where: { id: record.adminId }, select: { email: true } });
  if (admin) clear(`admin-login-fail:${admin.email}`);
  return { status: "done", message: "Your password has been changed. You can now sign in." };
}
