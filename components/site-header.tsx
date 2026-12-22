import Link from "next/link";
import { Suspense } from "react";
import { getCartCount } from "@/lib/cart";
import { getCustomer } from "@/lib/customer-auth";
import { formatPrice } from "@/lib/money";
import { getShopSettings } from "@/lib/shop";
import { Logo } from "@/components/brand";
import { MobileMenu } from "@/components/mobile-menu";

const NAV = [
  { href: "/#shop", label: "Shop" },
  { href: "/#shop", label: "Women" },
  { href: "/#shop", label: "Men" },
  { href: "/#shop", label: "Accessories" },
  { href: "/#about", label: "Our Story" },
];

export async function AnnouncementBar() {
  const { freeDeliveryOver, currency } = await getShopSettings();
  const text =
    freeDeliveryOver != null
      ? `Free delivery on orders over ${formatPrice(freeDeliveryOver, currency)} · New collection out now`
      : "New collection out now";
  return (
    <div className="bg-gold px-4 py-2.5 text-center text-[13px] font-semibold uppercase tracking-[0.08em] text-background">
      {text}
    </div>
  );
}

// Reads the cart cookie, so it streams in at request time.
async function CartCount() {
  const count = await getCartCount();
  return <span>({count})</span>;
}

// Reads the sign-in cookie, so it streams in at request time.
async function AccountLink() {
  const customer = await getCustomer();
  return customer ? <AccountLinkShell label="Account" href="/account" /> : <AccountLinkShell label="Sign in" href="/login" />;
}

function AccountLinkShell({ label, href }: { label?: string; href: string }) {
  return (
    <Link
      href={href}
      aria-label={label ? undefined : "Your account"}
      className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-[#3a3320] text-sm max-sm:w-11 sm:px-3.5 font-medium text-foreground hover:border-gold hover:text-gold"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
      </svg>
      {/* On phones only the icon shows, to keep the header on one row. */}
      {label && <span className="max-sm:sr-only">{label}</span>}
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="relative border-b border-line">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:gap-4 lg:py-5">
        <span className="sm:hidden">
          <Logo size="sm" />
        </span>
        <span className="max-sm:hidden">
          <Logo />
        </span>
        <nav aria-label="Main" className="hidden gap-x-7 text-sm font-medium tracking-[0.04em] lg:flex">
          {NAV.map((item) => (
            <Link key={item.label} href={item.href} className="text-foreground hover:text-gold-light">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/#shop"
            aria-label="Search"
            className="hidden size-11 items-center sm:flex justify-center rounded-full border border-[#3a3320] text-foreground hover:border-gold hover:text-gold"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
          </Link>
          <Suspense fallback={<AccountLinkShell href="/account" />}>
            <AccountLink />
          </Suspense>
          <Link
            href="/cart"
            aria-label="Cart"
            className="flex h-11 items-center gap-1.5 rounded-full bg-gold px-3.5 text-sm sm:gap-2 sm:px-[18px] font-semibold text-background hover:bg-gold-light hover:text-background"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 8h14l-1.5 12h-11z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="max-sm:hidden">Cart</span>
            <Suspense fallback={null}>
              <CartCount />
            </Suspense>
          </Link>
          <MobileMenu items={NAV} />
        </div>
      </div>
    </header>
  );
}
