import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNext } from "@/lib/customer-auth";
import { createGoogleRequest, googleAuthUrl, isGoogleConfigured } from "@/lib/google";

const GOOGLE_COOKIE = "vlynah_google";

// /auth/google?next=/account → sends the shopper to Google to choose an account.
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (!isGoogleConfigured()) {
    redirect(`/login?error=google-unavailable&next=${encodeURIComponent(next)}`);
  }

  const r = createGoogleRequest();
  (await cookies()).set(GOOGLE_COOKIE, JSON.stringify({ state: r.state, nonce: r.nonce, verifier: r.verifier, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // must survive the return trip from Google
    path: "/auth/google",
    maxAge: 60 * 10,
  });
  redirect(googleAuthUrl(request.nextUrl.origin, r));
}
