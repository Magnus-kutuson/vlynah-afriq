"use client";

import { useState, useTransition } from "react";
import { addToCart } from "@/app/actions/cart";
import { Spinner } from "@/components/spinner";

type Props = {
  productId: string;
  productName: string;
  priceLabel: string;
  sizes: string[];
  prints: string[];
  disabled?: boolean;
  disabledLabel?: string;
};

/**
 * Price + "Add +" button for a product card. Items with sizes or prints open
 * a small picker first, so every cart line has the options the shop needs.
 * The server checks everything again, so this is only for convenience.
 */
export function AddToCart({ productId, productName, priceLabel, sizes, prints, disabled, disabledLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState("");
  const [print, setPrint] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const needsChoice = sizes.length > 0 || prints.length > 0;

  function submit() {
    setMessage(null);
    startTransition(async () => {
      const result = await addToCart({ productId, size, print, quantity: 1 });
      if (result.ok) {
        setMessage({ ok: true, text: "Added to cart ✓" });
        setOpen(false);
        setSize("");
        setPrint("");
      } else {
        setMessage({ ok: false, text: result.error });
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-lg font-semibold text-gold">{priceLabel}</span>
        {disabled ? (
          <span className="flex h-10 items-center border border-[#3a3320] px-3.5 text-[13px] font-semibold text-[#9a927c]">
            {disabledLabel ?? "Unavailable"}
          </span>
        ) : (
          !open && (
            <button
              type="button"
              disabled={pending}
              aria-label={`Add ${productName} to cart`}
              onClick={() => {
                setMessage(null);
                if (needsChoice) setOpen(true);
                else submit();
              }}
              className="flex h-10 cursor-pointer items-center border border-gold px-3.5 text-[13px] font-semibold text-gold hover:bg-gold hover:text-background disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? (
                <span className="flex items-center gap-2">
                  <Spinner size={14} />
                  Adding…
                </span>
              ) : (
                "Add +"
              )}
            </button>
          )
        )}
      </div>

      {open && (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          {sizes.length > 0 && (
            <fieldset className="flex flex-col">
              <legend className="pb-2 text-xs tracking-[0.12em] text-muted">SIZE</legend>
              <div className="flex flex-wrap gap-1.5">
                {sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={size === s}
                    onClick={() => setSize(s)}
                    className={`h-10 min-w-11 cursor-pointer border px-2.5 text-[13px] ${
                      size === s ? "border-gold bg-gold text-background" : "border-[#3a3320] text-foreground hover:border-gold"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {prints.length > 0 && (
            <label className="flex flex-col gap-2 text-xs tracking-[0.12em] text-muted">
              PRINT
              <select
                value={print}
                onChange={(e) => setPrint(e.target.value)}
                className="h-11 border border-[#3a3320] bg-background px-2 text-sm tracking-normal text-foreground"
              >
                <option value="">Choose a print</option>
                {prints.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={submit}
              className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 bg-gold text-sm font-semibold text-background hover:bg-gold-light disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? (
                <>
                  <Spinner size={16} />
                  Adding…
                </>
              ) : (
                "Add to cart"
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setMessage(null);
              }}
              className="h-11 cursor-pointer border border-[#3a3320] px-4 text-sm text-muted hover:border-gold"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-gold" : "text-[#e8a598]"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
