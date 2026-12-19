import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckoutFooter, CheckoutHeader } from "@/components/checkout-header";
import { getCart } from "@/lib/cart";
import { getCustomer } from "@/lib/customer-auth";
import { formatPrice } from "@/lib/money";
import { getShopSettings } from "@/lib/shop";
import { CartLines } from "./cart-lines";

export const metadata: Metadata = { title: "Your cart · Vlynah Afriq Wears" };

const CHECKOUT_BUTTON =
  "flex h-[54px] items-center justify-center bg-gold font-semibold tracking-[0.04em] text-background hover:bg-gold-light hover:text-background";

export default function CartPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <CheckoutHeader>
        <Link href="/#shop" className="text-sm text-gold hover:text-gold-light">
          ← Continue shopping
        </Link>
      </CheckoutHeader>
      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-8 px-6 py-12">
        <Suspense fallback={<h1 className="text-4xl font-bold sm:text-5xl">Your cart</h1>}>
          <Cart />
        </Suspense>
      </main>
      <CheckoutFooter />
    </div>
  );
}

// Reads the cart cookie, so it runs at request time.
async function Cart() {
  const [cart, settings, customer] = await Promise.all([getCart(), getShopSettings(), getCustomer()]);
  const { currency, freeDeliveryOver } = settings;

  return (
    <>
      <div className="flex flex-wrap items-baseline gap-4">
        <h1 className="text-4xl font-bold sm:text-5xl">Your cart</h1>
        <span className="text-muted">
          {cart.count} item{cart.count === 1 ? "" : "s"}
        </span>
      </div>

      {cart.items.length === 0 ? (
        <div className="flex flex-col items-start gap-5 border border-line bg-panel p-10">
          <p className="text-lg text-muted">Your cart is empty.</p>
          <Link
            href="/#shop"
            className="flex h-12 items-center bg-gold px-7 font-semibold text-background hover:bg-gold-light hover:text-background"
          >
            Shop the collection
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-8">
          <CartLines
            currency={currency}
            items={cart.items.map((i) => ({
              index: i.index,
              slug: i.slug,
              name: i.name,
              options: [i.size && `Size ${i.size}`, i.print].filter(Boolean).join(" · "),
              quantity: i.quantity,
              lineTotal: i.lineTotal,
              image: i.image,
              problem: i.problem,
            }))}
          />

          <aside
            aria-labelledby="summary-heading"
            className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 border border-line bg-panel p-6 lg:sticky lg:top-6 lg:max-w-[400px]"
          >
            <h2 id="summary-heading" className="text-xl font-semibold">
              Order summary
            </h2>
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="text-foreground">{formatPrice(cart.subtotal, currency)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Delivery</span>
              <span className="text-foreground">Chosen at checkout</span>
            </div>
            {freeDeliveryOver != null && (
              <p className="text-sm text-gold">
                {cart.subtotal >= freeDeliveryOver
                  ? "Your order qualifies for free delivery."
                  : `Add ${formatPrice(freeDeliveryOver - cart.subtotal, currency)} more for free delivery.`}
              </p>
            )}
            <div className="flex justify-between border-t border-line pt-4 text-lg font-semibold">
              <span>Total before delivery</span>
              <span className="text-gold">{formatPrice(cart.subtotal, currency)}</span>
            </div>
            {cart.hasProblems ? (
              <p role="alert" className="border border-[#5a3a32] px-4 py-3 text-sm text-[#e8a598]">
                Please remove or change the items marked above before checking out.
              </p>
            ) : customer ? (
              <Link href="/checkout" className={CHECKOUT_BUTTON}>
                Proceed to checkout
              </Link>
            ) : (
              // An account is needed to order; sign-in and sign-up bring them back to checkout.
              <>
                <Link href="/login?next=%2Fcheckout" className={CHECKOUT_BUTTON}>
                  Sign in to check out
                </Link>
                <p className="text-center text-sm text-muted">
                  New here?{" "}
                  <Link href="/signup?next=%2Fcheckout" className="font-semibold text-gold hover:text-gold-light">
                    Create an account
                  </Link>
                </p>
              </>
            )}
            <span className="text-center text-[13px] text-[#9a927c]">Pay by direct bank transfer · No card needed</span>
          </aside>
        </div>
      )}
    </>
  );
}
