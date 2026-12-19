import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Heading } from "@/components/auth-ui";
import { CheckoutNote } from "@/components/auth-ui";
import { GoogleButton, OrDivider } from "@/components/google-button";
import { getCustomer, safeNext } from "@/lib/customer-auth";
import { isGoogleConfigured } from "@/lib/google";
import { CustomerLoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · Vlynah Afriq Wears" };

const GOOGLE_ERRORS: Record<string, string> = {
  "google-cancelled": "Google sign-in was cancelled.",
  "google-expired": "That Google sign-in took too long. Please try again.",
  "google-failed": "We couldn't sign you in with Google. Please try again.",
  "google-unverified": "Your Google email isn't verified yet, so we can't use it to sign in.",
  "google-unavailable": "Google sign-in isn't available right now. Please use your email and password.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex flex-col gap-7">
      <Heading title="Welcome back">Sign in to check out and see your orders.</Heading>
      <Suspense fallback={<div className="h-[420px]" />}>
        <LoginBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginBody({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getCustomer()) redirect(next);
  const notice = typeof params.error === "string" ? GOOGLE_ERRORS[params.error] : undefined;

  return (
    <div className="flex flex-col gap-6">
      {next === "/checkout" && <CheckoutNote />}
      <GoogleButton next={next} enabled={isGoogleConfigured()} />
      <OrDivider />
      <CustomerLoginForm next={next} notice={notice} />
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-gold hover:text-gold-light">
          Create an account
        </Link>
      </p>
    </div>
  );
}
