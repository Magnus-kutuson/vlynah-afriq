import "server-only";

// Sends emails (password reset links, for now).
//
// No email service is connected yet. In development the email is printed in
// the terminal running `npm run dev`, so the reset flow can be tested.
// Before going live, connect a provider (e.g. Resend, Postmark, Brevo) here.

export type Email = { to: string; subject: string; text: string };

export async function sendEmail(email: Email): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.log(`\n──── Email (not sent: no email service yet) ────\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n────────────────────────────────────────────────\n`);
    return;
  }
  throw new Error("No email service is configured. See lib/email.ts.");
}
