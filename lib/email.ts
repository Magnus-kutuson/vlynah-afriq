import "server-only";

// Sends emails through Resend (https://resend.com), using its web API, so no
// extra package is needed.
//
// Settings (in .env):
//   RESEND_API_KEY  the key from resend.com → API Keys
//   EMAIL_FROM      who emails come from, e.g. "Vlynah Afriq <orders@yourdomain.com>".
//                   Until your domain is verified in Resend, use
//                   "Vlynah Afriq <onboarding@resend.dev>" (it can then only
//                   send to the email address you signed up to Resend with).
//   EMAIL_REPLY_TO  optional: where customers' replies go, e.g. the shop's Gmail
//   SITE_URL        the shop's address, e.g. https://vlynahafriq.com (used in links)
//
// Without RESEND_API_KEY, in development the email is printed in the terminal
// running `npm run dev` instead of being sent.

export type Email = { to: string; subject: string; text: string; html?: string };

const RESEND_URL = "https://api.resend.com/emails";

/** False until RESEND_API_KEY is set: emails are then only printed in the terminal (development). */
export function emailServiceReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(email: Email): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n──── Email (not sent: RESEND_API_KEY isn't set) ────\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n────────────────────────────────────────────────\n`,
      );
      return;
    }
    throw new Error("No email service is configured: set RESEND_API_KEY and EMAIL_FROM.");
  }

  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM isn't set.");

  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      ...(email.html ? { html: email.html } : {}),
      ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    // Resend explains what's wrong (e.g. unverified domain) in the body.
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`Email to ${email.to} failed (${res.status}): ${detail}`);
  }
}

/** Sends an email, logging (not throwing) if it fails, so a shopper's order never fails because of an email. */
export async function sendEmailSafely(email: Email): Promise<void> {
  try {
    await sendEmail(email);
  } catch (e) {
    console.error("Email failed:", e instanceof Error ? e.message : e);
  }
}

/**
 * The shop's own address for links in emails. On the live site this must come
 * from SITE_URL, never from the request: anyone can send a fake Host header,
 * which would put their website into password reset links.
 */
export function siteUrl(): string {
  const url = process.env.SITE_URL?.replace(/\/$/, "");
  if (url) return url;
  if (process.env.NODE_ENV === "production") throw new Error("SITE_URL isn't set.");
  return "http://localhost:3000";
}

/** Makes text safe to put inside an HTML email. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
