"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestCustomerReset, resetCustomerPassword } from "@/app/actions/account";
import { requestPasswordReset, resetPassword } from "@/app/actions/auth";
import { Field, FormError, Heading, inputClass, PasswordInput, SubmitButton } from "@/components/auth-ui";

// Forgot-password and set-new-password forms, shared by shoppers and admins.
// `kind` picks which accounts the form works on.

type Kind = "customer" | "admin";
type State = { status: "idle" } | { status: "error"; message: string } | { status: "done"; message: string };

const ACTIONS = {
  customer: { request: requestCustomerReset, reset: resetCustomerPassword, base: "" },
  admin: { request: requestPasswordReset, reset: resetPassword, base: "/admin" },
} as const;

const initial: State = { status: "idle" };

export function ForgotForm({ kind }: { kind: Kind }) {
  const { request, base } = ACTIONS[kind];
  const [state, formAction, pending] = useActionState<State, FormData>(request, initial);

  if (state.status === "done") {
    return (
      <div className="flex flex-col items-start gap-5">
        <div className="flex size-16 items-center justify-center rounded-full border-2 border-gold">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.8" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" />
            <path d="M3 7l9 6 9-6" />
          </svg>
        </div>
        <Heading title="Check your email">{state.message}</Heading>
        <Link
          href={`${base}/login`}
          className="flex h-[52px] items-center border border-gold px-7 text-[15px] font-semibold text-gold hover:bg-gold hover:text-background"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  const error = state.status === "error" ? state.message : undefined;
  return (
    <div className="flex flex-col gap-7">
      <Heading title="Reset password">
        Enter your {kind === "admin" ? "admin " : ""}email and we’ll send you a link to set a new password.
      </Heading>
      <form action={formAction} className="flex flex-col gap-[18px]">
        <Field label="Email">
          <input
            name="email"
            type="email"
            autoComplete={kind === "admin" ? "username" : "email"}
            placeholder="you@example.com"
            required
            aria-invalid={Boolean(error)}
            aria-describedby="forgot-error"
            className={inputClass}
          />
        </Field>
        <FormError id="forgot-error" message={error} />
        <SubmitButton pending={pending} pendingText="Sending…">
          Send reset link
        </SubmitButton>
      </form>
      <Link href={`${base}/login`} className="flex min-h-11 items-center self-center text-sm text-gold hover:text-gold-light">
        ← Back to sign in
      </Link>
    </div>
  );
}

export function ResetForm({ kind, token }: { kind: Kind; token: string }) {
  const { reset, base } = ACTIONS[kind];
  const [state, formAction, pending] = useActionState<State, FormData>(reset, initial);

  if (state.status === "done") {
    return (
      <div className="flex flex-col items-start gap-5">
        <Heading title="Password changed">{state.message}</Heading>
        <Link
          href={`${base}/login`}
          className="flex h-[54px] items-center bg-gold px-8 font-semibold text-background hover:bg-gold-light hover:text-background"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const error = state.status === "error" ? state.message : undefined;
  return (
    <div className="flex flex-col gap-7">
      <Heading title="Set a new password">Use at least 10 characters. A short sentence is easy to remember.</Heading>
      <form action={formAction} className="flex flex-col gap-[18px]">
        <input type="hidden" name="token" value={token} />
        <Field label="New password">
          <PasswordInput name="password" autoComplete="new-password" minLength={10} required aria-describedby="reset-error" />
        </Field>
        <Field label="Type it again">
          <PasswordInput name="confirm" autoComplete="new-password" minLength={10} required aria-describedby="reset-error" />
        </Field>
        <FormError id="reset-error" message={error} />
        {error?.includes("expired") && (
          <Link href={`${base}/forgot-password`} className="text-sm text-gold hover:text-gold-light">
            Ask for a new reset link →
          </Link>
        )}
        <SubmitButton pending={pending} pendingText="Saving…">
          Save new password
        </SubmitButton>
      </form>
    </div>
  );
}

export function InvalidResetLink({ kind }: { kind: Kind }) {
  return (
    <div className="flex flex-col items-start gap-5">
      <Heading title="Link not valid">
        This reset link is incomplete. Please use the full link from the email, or ask for a new one.
      </Heading>
      <Link
        href={`${ACTIONS[kind].base}/forgot-password`}
        className="flex h-[52px] items-center border border-gold px-7 text-[15px] font-semibold text-gold hover:bg-gold hover:text-background"
      >
        Ask for a new link
      </Link>
    </div>
  );
}
