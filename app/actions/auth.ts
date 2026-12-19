"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { createSession, deleteSession } from "@/lib/session";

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

  const admin = await db.adminUser.findUnique({ where: { email } });
  const now = new Date();

  if (admin?.lockedUntil && admin.lockedUntil > now) {
    const minutes = Math.ceil((admin.lockedUntil.getTime() - now.getTime()) / 60000);
    return { status: "error", message: `Too many wrong tries. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.` };
  }

  const valid = await bcrypt.compare(parsed.data.password, admin?.passwordHash ?? (await getDummyHash()));

  if (!admin || !valid) {
    if (admin) {
      const attempts = admin.failedAttempts + 1;
      const lock = attempts >= MAX_ATTEMPTS;
      await db.adminUser.update({
        where: { id: admin.id },
        data: {
          failedAttempts: lock ? 0 : attempts,
          lockedUntil: lock ? new Date(now.getTime() + LOCK_MINUTES * 60000) : null,
        },
      });
      if (lock) {
        return { status: "error", message: `Too many wrong tries. The account is locked for ${LOCK_MINUTES} minutes.` };
      }
    }
    return { status: "error", message: GENERIC_LOGIN_ERROR };
  }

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

  const admin = await db.adminUser.findUnique({ where: { email: parsed.data.toLowerCase() } });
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

    const h = await headers();
    const origin = process.env.SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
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

  const record = await db.passwordResetToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { status: "error", message: "This reset link has expired or was already used. Please ask for a new one." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await db.$transaction([
    db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    db.adminUser.update({
      where: { id: record.adminId },
      data: { passwordHash, failedAttempts: 0, lockedUntil: null, passwordChangedAt: new Date() },
    }),
  ]);
  return { status: "done", message: "Your password has been changed. You can now sign in." };
}
