import type { Metadata } from "next";
import { Suspense } from "react";
import { Heading } from "@/components/auth-ui";
import { InvalidResetLink, ResetForm } from "@/components/password-forms";

export const metadata: Metadata = {
  title: "Set a new password · Vlynah Afriq Wears",
  // Keep the secret token in the link from being sent to other sites.
  referrer: "no-referrer",
};

export default function ResetPasswordPage({ searchParams }: PageProps<"/admin/reset-password">) {
  return (
    <Suspense fallback={<Heading title="Set a new password" />}>
      <Reset searchParams={searchParams} />
    </Suspense>
  );
}

async function Reset({ searchParams }: Pick<PageProps<"/admin/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  // Whether the token is still valid is checked when the form is sent.
  if (typeof token !== "string" || token.length < 20) return <InvalidResetLink kind="admin" />;
  return <ResetForm kind="admin" token={token} />;
}
