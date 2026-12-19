"use client";

import { useState, useTransition } from "react";
import { removeFromCart, updateCartQuantity } from "@/app/actions/cart";
import { ItemThumb } from "@/components/checkout-header";
import { formatPrice } from "@/lib/money";
import { Spinner } from "@/components/spinner";

type Line = {
  index: number;
  slug: string;
  name: string;
  options: string;
  quantity: number;
  lineTotal: number;
  image: { path: string; alt: string } | null;
  problem: string | null;
};

const MAX_QTY = 20;

export function CartLines({ items, currency }: { items: Line[]; currency: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Changing the cart updates the cart cookie, which makes Next.js re-render
  // this page with fresh totals from the server.
  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Something went wrong. Please try again.");
    });
  }

  return (
    <div className="relative flex min-w-0 flex-[2_1_560px] flex-col">
      <p role="status" aria-live="polite" className="empty:hidden mb-4 text-sm text-[#e8a598]">
        {error}
      </p>
      {pending && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <Spinner size={36} label="Updating your cart" className="text-gold" />
        </div>
      )}
      <ul className={`flex flex-col border-t border-line ${pending ? "opacity-40" : ""}`} aria-busy={pending}>
        {items.map((item) => (
          <li key={`${item.index}-${item.slug}-${item.options}`} className="flex flex-wrap items-center gap-4 border-b border-line py-5">
            <ItemThumb image={item.image} />
            <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-1">
              <span className="font-semibold">{item.name}</span>
              {item.options && <span className="text-sm text-muted">{item.options}</span>}
              {item.problem && <span className="text-sm text-[#e8a598]">{item.problem}</span>}
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => removeFromCart(item.index))}
                className="w-fit cursor-pointer py-1 text-[13px] text-[#9a927c] underline-offset-4 hover:text-gold hover:underline disabled:cursor-wait"
              >
                Remove
              </button>
            </div>
            <div className="flex items-center border border-[#3a3320]" role="group" aria-label={`Quantity of ${item.name}`}>
              <button
                type="button"
                disabled={pending}
                aria-label="Decrease quantity"
                onClick={() => run(() => updateCartQuantity(item.index, item.quantity - 1))}
                className="size-11 cursor-pointer text-lg hover:text-gold disabled:cursor-wait"
              >
                −
              </button>
              <span className="w-8 text-center" aria-live="polite">
                {item.quantity}
              </span>
              <button
                type="button"
                disabled={pending || item.quantity >= MAX_QTY}
                aria-label="Increase quantity"
                onClick={() => run(() => updateCartQuantity(item.index, item.quantity + 1))}
                className="size-11 cursor-pointer text-lg hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
              >
                +
              </button>
            </div>
            <span className="w-24 text-right font-semibold text-gold">{formatPrice(item.lineTotal, currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
