import Link from "next/link";
import { Suspense } from "react";
import { getCartCount } from "@/lib/cart";
import { getCustomer } from "@/lib/customer-auth";
import { formatPrice } from "@/lib/money";
import { getShopSettings } from "@/lib/shop";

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
      className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-[#3a3320] px-3.5 text-sm font-medium text-foreground hover:border-gold hover:text-gold"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
      </svg>
      {label}
    </Link>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3 text-foreground hover:text-foreground">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
        <rect x="9" y="9" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" transform="rotate(45 20 20)" className="text-gold" />
        <text x="20" y="25.5" textAnchor="middle" fontSize="15" fontWeight="700" className="fill-gold">
          V
        </text>
      </svg>
      <span className="flex flex-col leading-[1.1]">
        <span className="text-[22px] font-bold tracking-[0.06em]">VLYNAH</span>
        <span className="text-[11px] tracking-[0.32em] text-gold">AFRIQ WEARS</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-5">
        <Logo />
        <nav aria-label="Main" className="flex flex-wrap gap-x-7 gap-y-2 text-sm font-medium tracking-[0.04em]">
          {NAV.map((item) => (
            <Link key={item.label} href={item.href} className="text-foreground hover:text-gold-light">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/#shop"
            aria-label="Search"
            className="flex size-11 items-center justify-center rounded-full border border-[#3a3320] text-foreground hover:border-gold hover:text-gold"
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
            className="flex h-11 items-center gap-2 rounded-full bg-gold px-[18px] text-sm font-semibold text-background hover:bg-gold-light hover:text-background"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 8h14l-1.5 12h-11z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            Cart
            <Suspense fallback={null}>
              <CartCount />
            </Suspense>
          </Link>
        </div>
      </div>
    </header>
  );
}
