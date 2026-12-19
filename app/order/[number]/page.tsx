import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckoutFooter, CheckoutHeader, SecureBadge } from "@/components/checkout-header";
import { formatAmount, formatPrice } from "@/lib/money";
import { orderLabel, STATUS_LABELS } from "@/lib/order-status";
import { getCustomerOrder } from "@/lib/orders";
import { getBankDetails, getShopSettings } from "@/lib/shop";
import { ReceiptUpload } from "./receipt-upload";
import { LoadingNote } from "@/components/spinner";

export const metadata: Metadata = {
  title: "Your order · Vlynah Afriq Wears",
  robots: { index: false, follow: false },
};

export default function OrderPage({ params }: PageProps<"/order/[number]">) {
  return (
    <div className="flex min-h-screen flex-col">
      <CheckoutHeader>
        <SecureBadge />
      </CheckoutHeader>
      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-8 px-6 py-12">
        <Suspense fallback={<LoadingNote>Loading your order…</LoadingNote>}>
          <Order params={params} />
        </Suspense>
      </main>
      <CheckoutFooter />
    </div>
  );
}

// Only shows orders placed on this device (see lib/orders.ts), so order
// numbers can't be guessed to see other people's details.
async function Order({ params }: Pick<PageProps<"/order/[number]">, "params">) {
  const number = Number((await params).number);
  const [order, bank, { currency }] = await Promise.all([getCustomerOrder(number), getBankDetails(), getShopSettings()]);

  if (!order) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-4xl font-bold">Order not found</h1>
        <p className="leading-relaxed text-muted">
          We can only show an order on the device it was placed on.
          {bank.whatsappNumber ? ` For help with an order, message us on WhatsApp at ${bank.whatsappNumber}.` : ""}
        </p>
        <Link href="/" className="text-gold hover:text-gold-light">
          ← Back to the shop
        </Link>
      </div>
    );
  }

  const waitingForPayment = order.status === "PAYMENT_TO_CHECK" || order.status === "NOT_RECEIVED";

  return (
    <>
      <div className="flex flex-col items-start gap-4">
        <div className="flex size-16 items-center justify-center rounded-full border-2 border-gold">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="2" aria-hidden="true">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </div>
        <h1 className="text-4xl font-bold sm:text-5xl">Thank you{order.firstName ? `, ${order.firstName}` : ""}</h1>
        <p className="text-lg leading-relaxed text-muted">
          Order <span className="font-semibold text-gold">{orderLabel(order.number)}</span> has been received. Once we see your
          transfer in our account, we’ll confirm your order and start preparing it.
        </p>
        <span className="border border-[#3a3320] px-3 py-1 text-xs tracking-[0.08em] text-gold">{STATUS_LABELS[order.status]}</span>
      </div>

      {waitingForPayment && (
        <section aria-labelledby="pay-heading" className="flex flex-col gap-4 border border-gold/60 bg-[#14110a] p-6">
          <h2 id="pay-heading" className="text-xs font-semibold tracking-[0.2em] text-gold">
            {order.status === "NOT_RECEIVED" ? "WE HAVEN’T SEEN YOUR TRANSFER YET" : "IF YOU HAVEN’T PAID YET"}
          </h2>
          <div className="flex flex-wrap gap-x-10 gap-y-3">
            <Detail label="Account name" value={bank.accountName} />
            <Detail label="Bank" value={bank.bankName} />
            <Detail label="Account number" value={bank.accountNumber} />
          </div>
          <div className="flex flex-wrap gap-x-10 gap-y-3 border-t border-line pt-4">
            <Detail label="Amount to send" value={formatPrice(order.total, currency)} gold />
            <Detail label="Payment reference" value={order.paymentReference} />
          </div>
        </section>
      )}

      {waitingForPayment &&
        (order.hasReceipt ? (
          <p className="border border-line px-5 py-4 text-muted">
            <span className="text-gold">✓</span> We have your receipt. We’ll check it against our account soon.
          </p>
        ) : (
          <ReceiptUpload orderNumber={order.number} whatsappNumber={bank.whatsappNumber} />
        ))}

      <section aria-labelledby="summary-heading" className="flex flex-col gap-3 border border-line bg-panel p-6">
        <h2 id="summary-heading" className="text-xl font-semibold">
          Order summary
        </h2>
        <ul className="flex flex-col gap-2">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-4">
              <span>
                {item.name}
                {item.quantity > 1 && <span className="text-muted"> × {item.quantity}</span>}
                {(item.size || item.print) && (
                  <span className="block text-sm text-muted">{[item.size && `Size ${item.size}`, item.print].filter(Boolean).join(" · ")}</span>
                )}
              </span>
              <span className="font-semibold">{formatPrice(item.unitPrice * item.quantity, currency)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-1.5 border-t border-line pt-3 text-muted">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="text-foreground">{formatPrice(order.subtotal, currency)}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery ({order.deliveryName})</span>
            <span className="text-foreground">{formatAmount(order.deliveryFee, currency)}</span>
          </div>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
          <span>Total</span>
          <span className="text-gold">{formatPrice(order.total, currency)}</span>
        </div>
      </section>

      <Link
        href="/#shop"
        className="flex h-12 w-fit items-center bg-gold px-7 font-semibold text-background hover:bg-gold-light hover:text-background"
      >
        Continue shopping
      </Link>
    </>
  );
}

function Detail({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-[#9a927c]">{label}</span>
      <span className={`font-semibold ${gold ? "text-lg text-gold" : "text-foreground"}`}>{value}</span>
    </div>
  );
}
