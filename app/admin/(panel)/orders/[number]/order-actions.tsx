"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  cancelOrder,
  markOrderNotReceived,
  markOrderPaid,
  markOrderShipped,
  saveOrderNote,
  type AdminResult,
} from "@/app/actions/admin";
import { adminInput, ResultMessage } from "@/components/admin-ui";
import { Spinner } from "@/components/spinner";
import { ALLOWED_CHANGES, type OrderStatus } from "@/lib/order-status";

// What the owner can do next with an order, depending on where it is.

const QUESTION: Record<OrderStatus, string> = {
  PAYMENT_TO_CHECK: "Is the money in your bank account?",
  NOT_RECEIVED: "Has the money arrived since?",
  PAID: "Paid. Pack it up and send it, then mark it as shipped.",
  SHIPPED: "This order has been sent. Nothing more to do.",
  CANCELLED: "This order was cancelled. Any stock it held went back to the shop.",
};

export function OrderActions({
  orderId,
  status,
  note,
  whatsapp,
}: {
  orderId: string;
  status: OrderStatus;
  note: string;
  whatsapp: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<AdminResult | null>(null);
  const [noteText, setNoteText] = useState(note);
  const allowed = ALLOWED_CHANGES[status];

  function run(key: string, action: () => Promise<AdminResult>, message: string) {
    setBusy(key);
    setResult(null);
    startTransition(async () => {
      try {
        const res = await action();
        setResult(res.ok ? { ok: true, message: res.message ?? message } : res);
        if (res.ok) router.refresh();
      } catch {
        setResult({ ok: false, error: "Something went wrong. Reload the page and try again." });
      } finally {
        setBusy(null);
      }
    });
  }

  const label = (key: string, text: string) =>
    busy === key ? (
      <>
        <Spinner size={16} /> Saving…
      </>
    ) : (
      text
    );

  const gold = "flex h-12 cursor-pointer items-center gap-2 bg-gold px-6 font-semibold text-background hover:bg-gold-light disabled:cursor-wait disabled:opacity-60";
  const outline = "flex h-12 cursor-pointer items-center gap-2 border border-[#3a3320] px-5 text-foreground hover:border-gold hover:text-gold disabled:cursor-wait disabled:opacity-60";
  const danger = "flex h-12 cursor-pointer items-center gap-2 border border-[#5a3a32] px-5 text-[#e8a598] hover:border-[#e8a598] disabled:cursor-wait disabled:opacity-60";

  return (
    <section aria-labelledby="next-h" className="flex flex-col gap-5 border border-gold/50 bg-panel p-6">
      <h2 id="next-h" className="text-lg font-semibold">{QUESTION[status]}</h2>

      {allowed.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {allowed.includes("PAID") && (
            <button type="button" disabled={pending} className={gold} onClick={() => run("paid", () => markOrderPaid(orderId), "Marked as paid.")}>
              {label("paid", "Yes, mark as paid")}
            </button>
          )}
          {allowed.includes("SHIPPED") && (
            <button type="button" disabled={pending} className={gold} onClick={() => run("shipped", () => markOrderShipped(orderId), "Marked as shipped.")}>
              {label("shipped", "Mark as shipped")}
            </button>
          )}
          {allowed.includes("NOT_RECEIVED") && (
            <button
              type="button"
              disabled={pending}
              className={outline}
              onClick={() => run("missing", () => markOrderNotReceived(orderId, noteText), "Marked as not received. Let the customer know on WhatsApp.")}
            >
              {label("missing", "Not received yet")}
            </button>
          )}
          {allowed.includes("CANCELLED") && (
            <button
              type="button"
              disabled={pending}
              className={danger}
              onClick={() => {
                if (confirm("Cancel this order? Its items go back into stock. This can't be undone.")) {
                  run("cancel", () => cancelOrder(orderId, noteText), "Order cancelled.");
                }
              }}
            >
              {label("cancel", "Cancel order")}
            </button>
          )}
        </div>
      )}

      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="w-fit text-sm text-gold hover:text-gold-light">
          Message the customer on WhatsApp ↗
        </a>
      )}

      <ResultMessage result={result} />

      <label className="flex flex-col gap-1.5 text-[13px] text-muted">
        Private note (only admins see this)
        <textarea
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="e.g. Paid by MoMo from her sister's number"
          className={`${adminInput} h-auto py-3`}
        />
      </label>
      <button
        type="button"
        disabled={pending || noteText === note}
        className={`${outline} w-fit`}
        onClick={() => run("note", () => saveOrderNote(orderId, noteText), "Note saved.")}
      >
        {label("note", "Save note")}
      </button>
    </section>
  );
}
