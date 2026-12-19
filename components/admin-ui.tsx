"use client";

import type { ComponentProps, ReactNode } from "react";
import type { AdminResult } from "@/app/actions/admin";
import { Spinner } from "@/components/spinner";

// Small pieces shared by the admin settings forms.

export const adminInput =
  "h-12 w-full border border-[#3a3320] bg-background px-3.5 text-[15px] text-foreground placeholder:text-[#6f6853] focus:border-gold focus:outline-none";

/** Pesewas → what the admin types, e.g. 4000 → "40", 4050 → "40.50". */
export function amountToInput(amount: number | null): string {
  if (amount == null) return "";
  return amount % 100 === 0 ? String(amount / 100) : (amount / 100).toFixed(2);
}

export function AdminField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5 text-[13px] text-muted">
      {label}
      {children}
      {hint && <span className="text-xs text-[#9a927c]">{hint}</span>}
    </label>
  );
}

export function AdminInput(props: ComponentProps<"input">) {
  return <input className={adminInput} {...props} />;
}

export function ResultMessage({ result }: { result: AdminResult | null }) {
  return (
    <p role="status" aria-live="polite" className={`text-sm empty:hidden ${result?.ok ? "text-gold" : "text-[#e8a598]"}`}>
      {result ? (result.ok ? `✓ ${result.message ?? "Saved."}` : result.error) : null}
    </p>
  );
}

export function SaveButton({ pending, children = "Save" }: { pending: boolean; children?: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-12 cursor-pointer items-center gap-2.5 bg-gold px-7 font-semibold text-background hover:bg-gold-light disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? (
        <>
          <Spinner size={18} />
          Saving…
        </>
      ) : (
        children
      )}
    </button>
  );
}
