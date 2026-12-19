import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { LoadingNote } from "@/components/spinner";
import { confirmEmail } from "@/lib/email-check";

// Where the link in the "Confirm your email" message lands.

export const metadata: Metadata = {
  title: "Confirm your email · Vlynah Afriq Wears",
  robots: { index: false, follow: false },
  // Keeps the one-time link out of other sites' logs if the shopper clicks onward.
  referrer: "no-referrer",
};

export default function ConfirmEmailPage({ searchParams }: PageProps<"/confirm-email">) {
  return (
    <Suspense fallback={<LoadingNote>Confirming your email…</LoadingNote>}>
      <Confirm searchParams={searchParams} />
    </Suspense>
  );
}

async function Confirm({ searchParams }: { searchParams: PageProps<"/confirm-email">["searchParams"] }) {
  const { token } = await searchParams;
  // Using the link changes the database, so this always runs when the page is visited.
  await io();
  const ok = typeof token === "string" && (await confirmEmail(token));

  return ok ? (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Email confirmed</h1>
      <p className="text-muted">Thank you. You can now place orders.</p>
      <Link href="/checkout" className="flex h-12 w-fit items-center bg-gold px-7 font-semibold text-background hover:bg-gold-light hover:text-background">
        Continue to checkout
      </Link>
    </div>
  ) : (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">This link has expired</h1>
      <p className="text-muted">
        It may have been used already, or be more than a day old. Go to checkout and choose “Send the link again” to get a new one.
      </p>
      <Link href="/checkout" className="flex h-12 w-fit items-center bg-gold px-7 font-semibold text-background hover:bg-gold-light hover:text-background">
        Go to checkout
      </Link>
    </div>
  );
}
