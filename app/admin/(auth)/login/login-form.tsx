"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { login, type AuthState } from "@/app/actions/auth";
import { Field, FormError, inputClass, PasswordInput, SubmitButton } from "@/components/auth-ui";

const initial: AuthState = { status: "idle" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initial);
  // Kept in state so the email stays filled in after a wrong password.
  const [email, setEmail] = useState("");
  const error = state.status === "error" ? state.message : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-[18px]" aria-describedby="login-error">
      <Field label="Email">
        <input
          name="email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(error)}
          className={inputClass}
        />
      </Field>
      <Field label="Password">
        <PasswordInput
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          required
          aria-invalid={Boolean(error)}
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
          <input name="remember" type="checkbox" className="size-5 accent-gold" />
          Keep me signed in
        </label>
        <Link href="/admin/forgot-password" className="flex min-h-11 items-center text-sm text-gold hover:text-gold-light">
          Forgot password?
        </Link>
      </div>

      <FormError id="login-error" message={error} />
      <SubmitButton pending={pending} pendingText="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
