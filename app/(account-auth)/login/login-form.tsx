"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { customerLogin, type AccountState } from "@/app/actions/account";
import { Field, FormError, inputClass, PasswordInput, SubmitButton } from "@/components/auth-ui";

const initial: AccountState = { status: "idle" };

export function CustomerLoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, formAction, pending] = useActionState(customerLogin, initial);
  const [email, setEmail] = useState("");
  const error = state.status === "error" ? state.message : notice;

  return (
    <form action={formAction} className="flex flex-col gap-[18px]">
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={state.status === "error"}
          aria-describedby="login-error"
          className={inputClass}
        />
      </Field>
      <Field label="Password">
        <PasswordInput
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          required
          aria-invalid={state.status === "error"}
          aria-describedby="login-error"
        />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
          <input name="remember" type="checkbox" defaultChecked className="size-5 accent-gold" />
          Keep me signed in
        </label>
        <Link href="/forgot-password" className="flex min-h-11 items-center text-sm text-gold hover:text-gold-light">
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
