import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { LoadingNote } from "@/components/spinner";
import { getAdminOrders, getAdminStats } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { formatAmount } from "@/lib/money";
import { isOrderStatus, orderLabel, type OrderStatus } from "@/lib/order-status";

// The admin home: orders, with the ones that need the owner first.

export const metadata: Metadata = { title: "Orders" };

const FILTERS: { status: OrderStatus | null; label: string }[] = [
  { status: null, label: "All" },
  { status: "PAYMENT_TO_CHECK", label: "Payment to check" },
  { status: "NOT_RECEIVED", label: "Not received" },
  { status: "PAID", label: "Paid · to send" },
  { status: "SHIPPED", label: "Shipped" },
  { status: "CANCELLED", label: "Cancelled" },
];

export default function OrdersPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Suspense fallback={<span className="text-[13px] font-semibold tracking-[0.3em] text-gold">SHOP ADMIN</span>}>
          <Welcome />
        </Suspense>
        <h1 className="text-4xl font-bold">Orders</h1>
        <p className="max-w-2xl text-muted">
          Check each bank transfer against your bank statement before marking an order as paid.
        </p>
      </div>
      <Suspense fallback={<LoadingNote>Loading orders…</LoadingNote>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Welcome() {
  const admin = await requireAdmin();
  return (
    <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">
      WELCOME, {(admin.name || admin.email).toUpperCase()}
    </span>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const raw = (await searchParams).status;
  const status = typeof raw === "string" && isOrderStatus(raw) ? raw : undefined;
  const [stats, orders] = await Promise.all([getAdminStats(), getAdminOrders({ status, take: 100 })]);
  const { counts, currency } = stats;

  return (
    <>
      {!stats.checkoutOpen && (
        <Link href="/admin/settings" className="flex max-w-2xl flex-col gap-1 border border-[#5a3a32] p-5 hover:border-gold">
          <span className="font-semibold text-[#e8a598]">Checkout is paused</span>
          <span className="text-sm text-muted">Shoppers can&apos;t order until you add {stats.missing}. Open shop settings →</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="PAYMENT TO CHECK" value={counts.PAYMENT_TO_CHECK} href="/admin?status=PAYMENT_TO_CHECK" highlight={counts.PAYMENT_TO_CHECK > 0} />
        <Stat label="PAID · TO SEND" value={counts.PAID} href="/admin?status=PAID" highlight={counts.PAID > 0} />
        <Stat label="SHIPPED" value={counts.SHIPPED} href="/admin?status=SHIPPED" />
        <Stat
          label={`SALES IN ${stats.monthName.toUpperCase()}`}
          value={stats.salesThisMonth === 0 ? "GH₵0" : formatAmount(stats.salesThisMonth, currency)}
          note={`${stats.paidOrdersThisMonth} paid order${stats.paidOrdersThisMonth === 1 ? "" : "s"}`}
        />
      </div>

      <section aria-label="Orders" className="flex flex-col gap-4">
        <nav aria-label="Filter orders" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const on = (f.status ?? undefined) === status;
            const n = f.status ? counts[f.status] : null;
            return (
              <Link
                key={f.label}
                href={f.status ? `/admin?status=${f.status}` : "/admin"}
                aria-current={on ? "page" : undefined}
                className="flex h-10 items-center gap-2 border border-[#3a3320] px-4 text-sm text-muted hover:border-gold hover:text-gold aria-[current=page]:border-gold aria-[current=page]:bg-gold aria-[current=page]:font-semibold aria-[current=page]:text-background"
              >
                {f.label}
                {n ? <span className="text-xs opacity-80">{n}</span> : null}
              </Link>
            );
          })}
        </nav>

        {orders.length === 0 ? (
          <div className="border border-line bg-panel p-10 text-center text-muted">
            {status ? "No orders here right now." : "No orders yet. They'll appear here as soon as shoppers check out."}
          </div>
        ) : (
          <div className="overflow-x-auto border border-line [scrollbar-color:#3a3320_transparent]">
            <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
              <thead className="bg-panel text-xs font-semibold tracking-[0.12em] text-[#9a927c]">
                <tr>
                  <th scope="col" className="px-4 py-3">ORDER</th>
                  <th scope="col" className="px-4 py-3">CUSTOMER</th>
                  <th scope="col" className="px-4 py-3 text-right">AMOUNT</th>
                  <th scope="col" className="px-4 py-3">STATUS</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const s: OrderStatus = isOrderStatus(o.status) ? o.status : "PAYMENT_TO_CHECK";
                  const itemCount = o.items.reduce((n, i) => n + i.quantity, 0);
                  return (
                    <tr key={o.id} className="border-t border-line hover:bg-[#12100c]">
                      <th scope="row" className="px-4 py-3.5 font-semibold">
                        <span className="flex flex-col">
                          {orderLabel(o.number)}
                          <span className="text-xs font-normal text-[#9a927c]">{formatDate(o.createdAt)}</span>
                        </span>
                      </th>
                      <td className="px-4 py-3.5">
                        <span className="flex flex-col">
                          {o.firstName} {o.lastName}
                          <span className="text-xs text-[#9a927c]">
                            {itemCount} item{itemCount === 1 ? "" : "s"} · {o.city}
                            {o.receiptPath ? " · receipt sent" : ""}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-gold">{formatAmount(o.total, currency)}</td>
                      <td className="px-4 py-3.5"><OrderStatusBadge status={s} /></td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/admin/orders/${o.number}`}
                          className={`inline-flex h-10 items-center whitespace-nowrap px-4 text-sm font-semibold ${
                            s === "PAYMENT_TO_CHECK" || s === "PAID"
                              ? "bg-gold text-background hover:bg-gold-light"
                              : "border border-[#3a3320] text-foreground hover:border-gold hover:text-gold"
                          }`}
                        >
                          {s === "PAYMENT_TO_CHECK" ? "Check payment" : s === "PAID" ? "Send order" : "View"}
                          <span className="sr-only"> for {orderLabel(o.number)}</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function Stat({ label, value, note, href, highlight }: { label: string; value: number | string; note?: string; href?: string; highlight?: boolean }) {
  const body = (
    <>
      <span className="text-[11px] font-semibold tracking-[0.14em] text-[#9a927c]">{label}</span>
      <span className={`text-3xl font-bold ${highlight ? "text-gold" : "text-foreground"}`}>{value}</span>
      {note && <span className="text-xs text-[#9a927c]">{note}</span>}
    </>
  );
  const cls = `flex flex-col gap-1.5 border bg-panel p-5 ${highlight ? "border-gold/60" : "border-line"}`;
  return href ? (
    <Link href={href} className={`${cls} text-foreground hover:border-gold hover:text-foreground`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function formatDate(d: Date) {
  return d.toLocaleDateString("en-GH", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
