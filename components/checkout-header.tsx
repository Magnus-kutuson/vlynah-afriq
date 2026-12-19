import { Logo } from "@/components/brand";
import type { ReactNode } from "react";

// Slim header for the cart and checkout pages, so shoppers stay focused on buying.

export function CheckoutHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-5">
        <Logo />
        {children}
      </div>
    </header>
  );
}

export function CheckoutFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-2 px-6 py-6 text-[13px] text-[#9a927c]">
        <span>Vlynah Afriq Wears</span>
        <span>Pay by direct bank transfer · Tailored to order</span>
      </div>
    </footer>
  );
}

export function SecureBadge() {
  return (
    <span className="flex items-center gap-2 text-sm text-muted">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.8" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
      Secure checkout
    </span>
  );
}

export function ItemThumb({ image }: { image: { path: string; alt: string } | null }) {
  return (
    <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden border border-line bg-[#1a1710]">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- small thumbnails; product photos may come from /media
        <img src={image.path} alt={image.alt} className="size-full object-cover object-top" loading="lazy" />
      ) : (
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1" aria-hidden="true">
          <path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z" />
        </svg>
      )}
    </span>
  );
}
