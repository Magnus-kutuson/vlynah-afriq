import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Heading } from "@/components/auth-ui";
import { getAdmin } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Admin sign in · Vlynah Afriq Wears" };

export default function LoginPage() {
  return (
    <>
      <Suspense fallback={null}>
        <SendSignedInAdminToDashboard />
      </Suspense>
      <div className="flex flex-col gap-7">
        <Heading title="Welcome back">Sign in to manage Vlynah Afriq Wears.</Heading>
        <LoginForm />
        <div className="flex items-start gap-3 border border-line px-4 py-3.5 text-[13px] leading-relaxed text-[#9a927c]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.8" aria-hidden="true" className="mt-0.5 shrink-0">
            <rect x="5" y="11" width="14" height="10" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span>Only the shop owner and invited staff can sign in. After 5 wrong tries the account locks for 15 minutes.</span>
        </div>
      </div>
    </>
  );
}

// Reads the session cookie, so it runs at request time inside Suspense.
async function SendSignedInAdminToDashboard() {
  if (await getAdmin()) redirect("/admin");
  return null;
}
