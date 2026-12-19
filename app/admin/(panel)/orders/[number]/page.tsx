import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { LoadingNote } from "@/components/spinner";
import { getAdminOrder } from "@/lib/admin-data";
import { db } from "@/lib/db";
import { formatAmount, formatPrice } from "@/lib/money";
import { isOrderStatus, orderLabel } from "@/lib/order-status";
import { OrderActions } from "./order-actions";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[number]">): Promise<Metadata> {
  const { number } = await params;
  return { title: `Order ${orderLabel(Number(number))}` };
}

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[number]">) {
  return (
    <div className="flex w-full max-w-[1000px] flex-col gap-8">
      <Link href="/admin" className="w-fit text-sm text-gold hover:text-gold-light">
        ← All orders
      </Link>
      <Suspense fallback={<LoadingNote>Loading order…</LoadingNote>}>
        <OrderDetail params={params} />
      </Suspense>
    </div>
  );
}

const IMAGE_RECEIPT = /\.(png|jpe?g|webp)$/i;

async function OrderDetail({ params }: { params: PageProps<"/admin/orders/[number]">["params"] }) {
  const { number } = await params;
  // getAdminOrder() checks the admin is signed in.
  const order = await getAdminOrder(Number(number));
  if (!order) notFound();

  const status = isOrderStatus(order.status) ? order.status : "PAYMENT_TO_CHECK";
  const settings = await db.shopSettings.findUnique({ where: { id: 1 }, select: { currency: true } });
  const currency = settings?.currency ?? "GHS";
  const receiptUrl = order.receiptPath ? `/admin/receipts/${encodeURIComponent(order.receiptPath)}` : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-4xl font-bold">{orderLabel(order.number)}</h1>
        <OrderStatusBadge status={status} />
      </div>
      <p className="-mt-5 text-sm text-[#9a927c]">
        Ordered {formatDateTime(order.createdAt)}
        {order.paidAt && ` · Paid ${formatDateTime(order.paidAt)}`}
        {order.shippedAt && ` · Shipped ${formatDateTime(order.shippedAt)}`}
      </p>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Payment: what the owner compares with their bank statement */}
          <section aria-labelledby="pay-h" className="flex flex-col gap-5 border border-line bg-panel p-6">
            <h2 id="pay-h" className="text-[13px] font-semibold tracking-[0.2em] text-[#9a927c]">PAYMENT</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1 border border-gold/50 p-4">
                <span className="text-xs text-muted">Amount due</span>
                <span className="text-[28px] leading-tight font-bold break-words text-gold">{formatAmount(order.total, currency)}</span>
              </div>
              <div className="flex flex-col gap-1 border border-[#3a3320] p-4">
                <span className="text-xs text-muted">Reference to look for</span>
                <span className="text-xl font-semibold break-words">{order.paymentReference}</span>
              </div>
            </div>
            <p className="text-sm text-muted">
              {order.customerSaysPaid ? "✓ The customer says they have made the transfer." : "The customer hasn't said they've paid yet."}
            </p>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold tracking-[0.14em] text-[#9a927c]">CUSTOMER&apos;S RECEIPT</span>
              {!receiptUrl ? (
                <p className="border border-dashed border-[#3a3320] p-5 text-sm text-muted">No receipt uploaded yet.</p>
              ) : IMAGE_RECEIPT.test(order.receiptPath ?? "") ? (
                <a href={receiptUrl} target="_blank" rel="noopener" className="block w-fit border border-[#3a3320] hover:border-gold">
                  {/* eslint-disable-next-line @next/next/no-img-element -- private file, served only to admins */}
                  <img src={receiptUrl} alt={`Payment receipt for ${orderLabel(order.number)}`} className="max-h-[280px] w-auto max-w-full" />
                  <span className="block px-3 py-2 text-xs text-gold">Open full size ↗</span>
                </a>
              ) : (
                <a href={receiptUrl} target="_blank" rel="noopener" className="w-fit border border-[#3a3320] px-4 py-3 text-sm text-gold hover:border-gold">
                  Open the receipt (PDF) ↗
                </a>
              )}
            </div>
          </section>

          <OrderActions
            orderId={order.id}
            status={status}
            note={order.adminNote}
            whatsapp={whatsappLink(order.phone, `Hello ${order.firstName}, this is Vlynah Afriq about your order ${orderLabel(order.number)}.`)}
          />

          {/* Items */}
          <section aria-labelledby="items-h" className="flex flex-col gap-4 border border-line bg-panel p-6">
            <h2 id="items-h" className="text-[13px] font-semibold tracking-[0.2em] text-[#9a927c]">ITEMS</h2>
            <ul className="flex flex-col divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <span className="flex flex-col">
                    <span className="font-semibold">
                      {i.quantity} × {i.name}
                    </span>
                    <span className="text-sm text-muted">{[i.size && `Size ${i.size}`, i.print].filter(Boolean).join(" · ") || "—"}</span>
                  </span>
                  <span>{formatPrice(i.unitPrice * i.quantity, currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
              <Row label="Subtotal" value={formatAmount(order.subtotal, currency)} />
              <Row label={`Delivery (${order.deliveryName})`} value={formatAmount(order.deliveryFee, currency)} />
              <Row label="Total" value={formatAmount(order.total, currency)} strong />
            </dl>
          </section>
        </div>

        {/* Customer */}
        <aside aria-labelledby="cust-h" className="flex h-fit flex-col gap-5 border border-line bg-panel p-6">
          <h2 id="cust-h" className="text-[13px] font-semibold tracking-[0.2em] text-[#9a927c]">CUSTOMER</h2>
          <div className="flex flex-col gap-1">
            <span className="text-lg font-semibold">
              {order.firstName} {order.lastName}
            </span>
            <a href={`mailto:${order.email}`} className="text-sm break-all text-gold hover:text-gold-light">{order.email}</a>
            <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`} className="text-sm text-gold hover:text-gold-light">{order.phone}</a>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-[0.14em] text-[#9a927c]">DELIVER TO</span>
            <address className="text-sm leading-relaxed not-italic text-foreground">
              {order.street}
              <br />
              {order.city}, {order.region}
              <br />
              {order.country}
            </address>
            <span className="text-sm text-muted">{order.deliveryName}</span>
          </div>
          {order.customerId ? (
            <span className="text-xs text-[#9a927c]">Ordered from their shop account.</span>
          ) : null}
        </aside>
      </div>
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "text-base font-bold text-gold" : "text-muted"}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function formatDateTime(d: Date) {
  return d.toLocaleString("en-GH", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** A WhatsApp chat link with a message ready to send. Ghana numbers like 024… become 23324…. */
function whatsappLink(phone: string, text: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "233" + digits.slice(1);
  if (digits.length < 9) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
