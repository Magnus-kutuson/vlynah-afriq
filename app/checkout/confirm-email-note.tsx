"use client";

import { useActionState } from "react";
import { resendEmailCheck, type AccountState } from "@/app/actions/account";
import { Spinner } from "@/components/spinner";

/** Shown at checkout until the shopper has clicked the link in their confirmation email. */
export function ConfirmEmailNote({ email }: { email: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(resendEmailCheck, { status: "idle" });

  return (
    <div className="flex max-w-xl flex-col gap-4 border border-gold/60 bg-panel p-8">
      <h2 className="text-xl font-semibold">Please confirm your email first</h2>
      <p className="leading-relaxed text-muted">
        We sent a link to <strong className="break-all text-foreground">{email}</strong>. Click it, then come back here to place your
        order. It keeps anyone from ordering in your name. Can&apos;t find it? Check your spam folder.
      </p>
      <form action={action} className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="flex h-11 cursor-pointer items-center gap-2 border border-[#3a3320] px-5 text-sm text-foreground hover:border-gold hover:text-gold disabled:cursor-wait disabled:opacity-60"
        >
          {pending && <Spinner size={16} />}
          {pending ? "Sending…" : "Send the link again"}
        </button>
        <p role="status" aria-live="polite" className={`text-sm empty:hidden ${state.status === "error" ? "text-[#e8a598]" : "text-gold"}`}>
          {state.status === "idle" ? null : state.message}
        </p>
      </form>
    </div>
  );
}
