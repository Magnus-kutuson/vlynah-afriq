"use client";

import { useActionState } from "react";
import { uploadReceipt, type ReceiptState } from "@/app/actions/checkout";
import { Spinner } from "@/components/spinner";

const initial: ReceiptState = { status: "idle" };

export function ReceiptUpload({ orderNumber, whatsappNumber }: { orderNumber: number; whatsappNumber: string }) {
  const [state, formAction, pending] = useActionState(uploadReceipt, initial);

  if (state.status === "done") {
    return (
      <p role="status" className="border border-line px-5 py-4 text-muted">
        <span className="text-gold">✓</span> Thank you, we have your receipt. We’ll check it against our account soon.
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 border border-line p-6">
      <h2 className="text-xs font-semibold tracking-[0.2em] text-gold">NOT SENT YOUR RECEIPT YET?</h2>
      <p className="leading-relaxed text-muted">
        Upload a screenshot or PDF of your transfer so we can match it faster
        {whatsappNumber ? `, or send it on WhatsApp to ${whatsappNumber} with your order number` : ""}.
      </p>
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input
        name="receipt"
        type="file"
        required
        accept="image/jpeg,image/png,image/webp,application/pdf"
        aria-label="Payment receipt (screenshot or PDF, up to 5 MB)"
        className="border border-dashed border-[#3a3320] bg-background p-3 text-sm text-foreground file:mr-3 file:cursor-pointer file:border-0 file:bg-gold file:px-3 file:py-1.5 file:font-semibold file:text-background"
      />
      {state.status === "error" && (
        <p role="alert" className="text-sm text-[#e8a598]">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-fit cursor-pointer items-center gap-2.5 border border-gold px-6 font-semibold text-gold hover:bg-gold hover:text-background disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner size={18} />
            Uploading…
          </>
        ) : (
          "Upload receipt"
        )}
      </button>
    </form>
  );
}
