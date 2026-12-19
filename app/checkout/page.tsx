import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutFooter, CheckoutHeader, SecureBadge } from "@/components/checkout-header";
import { getCart } from "@/lib/cart";
import { requireCustomer } from "@/lib/customer-auth";
import { getBankDetails, getDeliveryOptions, getShopSettings } from "@/lib/shop";
import { CheckoutForm } from "./checkout-form";
import { ConfirmEmailNote } from "./confirm-email-note";
import { LoadingNote } from "@/components/spinner";

export const metadata: Metadata = {
  title: "Checkout · Vlynah Afriq Wears",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <CheckoutHeader>
        <SecureBadge />
      </CheckoutHeader>
      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-6 px-6 py-10">
        <nav aria-label="Checkout steps" className="flex flex-wrap gap-2 text-xs tracking-[0.12em] text-[#9a927c]">
          <Link href="/cart" className="text-gold hover:text-gold-light">
            CART
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="step" className="text-foreground">
            DETAILS &amp; BANK TRANSFER
          </span>
          <span aria-hidden="true">/</span>
          <span>CONFIRMATION</span>
        </nav>
        <h1 className="text-4xl font-bold sm:text-5xl">Checkout</h1>
        <Suspense fallback={<LoadingNote>Loading your order…</LoadingNote>}>
          <Checkout />
        </Suspense>
      </main>
      <CheckoutFooter />
    </div>
  );
}

// Reads the cart and sign-in cookies, so it runs at request time.
async function Checkout() {
  // Shoppers need an account to order: send them to sign in (or sign up), then back here.
  const customer = await requireCustomer("/checkout");
  const [cart, bank, delivery, settings] = await Promise.all([getCart(), getBankDetails(), getDeliveryOptions(), getShopSettings()]);

  if (cart.items.length === 0 || cart.hasProblems) redirect("/cart");

  // New shoppers confirm their email (by the emailed link) before their first order.
  if (!customer.emailConfirmed) return <ConfirmEmailNote email={customer.email} />;

  if (!bank.isComplete || delivery.length === 0) {
    return (
      <div className="flex max-w-xl flex-col gap-4 border border-line bg-panel p-8">
        <h2 className="text-xl font-semibold">Online orders are paused for a moment</h2>
        <p className="leading-relaxed text-muted">
          We can’t take orders on the website right now.
          {bank.whatsappNumber ? ` Please send us a message on WhatsApp at ${bank.whatsappNumber} and we’ll help you order.` : " Please contact us and we’ll help you order."}
        </p>
        <Link href="/cart" className="text-gold hover:text-gold-light">
          ← Back to cart
        </Link>
      </div>
    );
  }

  const [firstName, ...rest] = customer.name.trim().split(/\s+/);

  return (
    <CheckoutForm
      currency={settings.currency}
      subtotal={cart.subtotal}
      freeDeliveryOver={settings.freeDeliveryOver}
      lines={cart.items.map((i) => ({
        key: `${i.index}`,
        name: i.name,
        options: [i.size && `Size ${i.size}`, i.print].filter(Boolean).join(" · "),
        quantity: i.quantity,
        lineTotal: i.lineTotal,
        image: i.image,
      }))}
      delivery={delivery}
      bank={bank}
      prefill={{ email: customer.email, firstName: firstName ?? "", lastName: rest.join(" ") }}
    />
  );
}
