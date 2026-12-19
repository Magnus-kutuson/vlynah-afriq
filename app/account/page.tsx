import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { customerLogout } from "@/app/actions/account";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { requireCustomer } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { formatAmount } from "@/lib/money";
import { isOrderStatus, orderLabel, STATUS_LABELS } from "@/lib/order-status";
import { getShopSettings } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Your account · Vlynah Afriq Wears",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-10 px-6 py-12">
        <Suspense fallback={<h1 className="text-4xl font-bold">Your account</h1>}>
          <Account />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Account() {
  const customer = await requireCustomer("/account");
  const [orders, { currency }] = await Promise.all([
    db.order.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { number: true, status: true, total: true, createdAt: true, _count: { select: { items: true } } },
    }),
    getShopSettings(),
  ]);

  const signInWith = [customer.hasPassword && "email and password", customer.hasGoogle && "Google"].filter(Boolean).join(" and ");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">YOUR ACCOUNT</span>
          <h1 className="text-4xl font-bold">Hello, {customer.name || "there"}</h1>
          <p className="text-muted">
            {customer.email}
            {signInWith && <> · You sign in with {signInWith}</>}
          </p>
        </div>
        <form action={customerLogout}>
          <button
            type="submit"
            className="h-11 cursor-pointer border border-[#3a3320] px-5 text-sm text-foreground hover:border-gold hover:text-gold"
          >
            Sign out
          </button>
        </form>
      </div>

      <section aria-labelledby="orders-heading" className="flex flex-col gap-4">
        <h2 id="orders-heading" className="text-2xl font-semibold">
          Your orders
        </h2>
        {orders.length === 0 ? (
          <div className="flex flex-col items-start gap-4 border border-line bg-panel p-8">
            <p className="text-muted">You haven’t placed an order yet.</p>
            <Link
              href="/#shop"
              className="flex h-11 items-center bg-gold px-6 font-semibold text-background hover:bg-gold-light hover:text-background"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col border border-line">
            {orders.map((o) => (
              <li key={o.number} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 last:border-b-0">
                <div className="flex flex-col">
                  <Link href={`/order/${o.number}`} className="font-semibold text-foreground underline-offset-4 hover:text-gold hover:underline">
                    {orderLabel(o.number)}
                  </Link>
                  <span className="text-sm text-muted">
                    {o.createdAt.toLocaleDateString("en-GH", { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                    {o._count.items} item{o._count.items === 1 ? "" : "s"}
                  </span>
                </div>
                <span className="border border-[#3a3320] px-3 py-1 text-xs tracking-[0.08em] text-gold">
                  {isOrderStatus(o.status) ? STATUS_LABELS[o.status] : o.status}
                </span>
                <span className="font-semibold">{formatAmount(o.total, currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
