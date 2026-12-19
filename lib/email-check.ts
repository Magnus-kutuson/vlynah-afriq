import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { escapeHtml, sendEmailSafely, siteUrl } from "@/lib/email";

// Confirming a shopper's email: a link is emailed at sign-up, and they must
// click it before their first order. This proves the address is theirs, so
// nobody can open an account (and place orders) in someone else's name.
// Shoppers who sign in with Google are already confirmed by Google.

const LINK_HOURS = 24;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Emails a fresh confirmation link (any older unused link stops working). */
export async function sendEmailCheck(customer: { id: string; email: string; name: string }) {
  await db.customerEmailToken.deleteMany({ where: { customerId: customer.id, usedAt: null } });
  const token = randomBytes(32).toString("base64url");
  await db.customerEmailToken.create({
    data: { customerId: customer.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + LINK_HOURS * 3600_000) },
  });

  const link = `${siteUrl()}/confirm-email?token=${token}`;
  const first = customer.name.split(" ")[0] || "there";
  await sendEmailSafely({
    to: customer.email,
    subject: "Confirm your email for Vlynah Afriq",
    text: `Hello ${first},\n\nPlease confirm your email so you can place orders:\n\n${link}\n\nThe link works for ${LINK_HOURS} hours. If you didn't create an account, you can ignore this email.\n\nVlynah Afriq · Tailored to your taste`,
    html: `<!DOCTYPE html><html><body style="margin:0;background:#0b0b0b;padding:28px 14px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#141210;border:1px solid #2a2618;color:#f5f1e6;font-size:15px;line-height:1.55">
<tr><td style="padding:24px 28px;border-bottom:1px solid #d4af37;text-align:center;font-family:Georgia,serif;font-size:24px;letter-spacing:6px;color:#d4af37">VLYNAH<div style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:6px">AFRIQ</div></td></tr>
<tr><td style="padding:28px">
<p>Hello ${escapeHtml(first)},</p>
<p>Please confirm your email so you can place orders.</p>
<p style="margin:26px 0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#d4af37;color:#0b0b0b;padding:13px 24px;font-weight:bold;text-decoration:none">Confirm my email</a></p>
<p style="color:#9a927c;font-size:13px">The link works for ${LINK_HOURS} hours. If you didn't create an account, you can ignore this email.</p>
</td></tr></table></body></html>`,
  });
}

/** Uses a link from the email. Returns false if it's wrong, expired or already used. */
export async function confirmEmail(token: string): Promise<boolean> {
  if (token.length < 20 || token.length > 200) return false;
  const record = await db.customerEmailToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record) return false;
  return db.$transaction(async (tx) => {
    // Claims the link only if it's still unused, so it works exactly once.
    const claim = await tx.customerEmailToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claim.count === 0) return false;
    await tx.customer.update({ where: { id: record.customerId }, data: { emailVerifiedAt: new Date() } });
    return true;
  });
}
