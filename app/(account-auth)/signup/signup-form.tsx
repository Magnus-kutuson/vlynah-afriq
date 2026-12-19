"use client";

import { useActionState, useState } from "react";
import { signUp, type AccountState } from "@/app/actions/account";
import { Field, FormError, inputClass, PasswordInput, SubmitButton } from "@/components/auth-ui";

const initial: AccountState = { status: "idle" };

export function SignUpForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signUp, initial);
  // Kept in state so they stay filled in if the form comes back with an error.
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const fieldErrors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const error = state.status === "error" ? state.message : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-[18px]" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field label="Full name">
        <input
          name="name"
          autoComplete="name"
          placeholder="Ama Mensah"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby="name-error"
          className={inputClass}
        />
        <FieldError id="name-error" message={fieldErrors.name} />
      </Field>
      <Field label="Email">
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby="email-error"
          className={inputClass}
        />
        <FieldError id="email-error" message={fieldErrors.email} />
      </Field>
      <Field label="Password">
        <PasswordInput
          name="password"
          autoComplete="new-password"
          placeholder="At least 10 characters"
          required
          minLength={10}
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby="password-error"
        />
        <FieldError id="password-error" message={fieldErrors.password} />
      </Field>
      <FormError id="signup-error" message={fieldErrors && Object.keys(fieldErrors).length ? undefined : error} />
      <SubmitButton pending={pending} pendingText="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return <span id={id} hidden />;
  return (
    <span id={id} className="text-[13px] text-[#e8a598]">
      {message}
    </span>
  );
}
