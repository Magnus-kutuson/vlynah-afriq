"use client";

import { useState, type ComponentProps, type ReactNode } from "react";

// Small building blocks shared by the admin sign-in forms.

export const inputClass =
  "h-[52px] w-full border border-[#3a3320] bg-background px-4 text-[15px] text-foreground placeholder:text-[#6f6853] focus:border-gold focus:outline-none aria-[invalid=true]:border-[#e8a598]";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] text-muted">
      {label}
      {children}
    </label>
  );
}

export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={show ? "text" : "password"} className={`${inputClass} pr-[72px]`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute right-1 top-1 h-11 cursor-pointer px-3 text-[13px] font-semibold text-gold hover:text-gold-light"
      >
        {show ? "Hide" : "Show"}
      </button>
    </span>
  );
}

export function SubmitButton({ pending, children, pendingText }: { pending: boolean; children: ReactNode; pendingText: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-[54px] cursor-pointer bg-gold text-base font-semibold tracking-[0.04em] text-background hover:bg-gold-light disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function FormError({ id, message }: { id: string; message?: string }) {
  return (
    <p id={id} role="alert" aria-live="assertive" className="min-h-0 text-sm text-[#e8a598] empty:hidden">
      {message}
    </p>
  );
}

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-4xl font-bold sm:text-[40px]">{title}</h1>
      {children && <p className="text-[15px] leading-relaxed text-muted">{children}</p>}
    </div>
  );
}
