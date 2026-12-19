import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Heading } from "@/components/auth-ui";
import { CheckoutNote } from "@/components/auth-ui";
import { GoogleButton, OrDivider } from "@/components/google-button";
import { getCustomer, safeNext } from "@/lib/customer-auth";
import { isGoogleConfigured } from "@/lib/google";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = { title: "Create an account · Vlynah Afriq Wears" };

export default function SignUpPage({ searchParams }: PageProps<"/signup">) {
  return (
    <div className="flex flex-col gap-7">
      <Heading title="Create your account">You need one to place orders. It also keeps track of them for you.</Heading>
      <Suspense fallback={<div className="h-[460px]" />}>
        <SignUpBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SignUpBody({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);

  return (
    <div className="flex flex-col gap-6">
      {next === "/checkout" && <CheckoutNote />}
      <GoogleButton next={next} enabled={isGoogleConfigured()} />
      <OrDivider />
      <SignUpForm next={next} />
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-gold hover:text-gold-light">
          Sign in
        </Link>
      </p>
    </div>
  );
}
