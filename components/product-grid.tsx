"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AddToCart } from "@/components/add-to-cart";

export type GridProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  priceLabel: string;
  sizes: string[];
  prints: string[];
  isNew: boolean;
  soldOut: boolean;
  image: { path: string; alt: string } | null;
};

type Category = { value: string; label: string };

export function ProductGrid({ products, categories }: { products: GridProduct[]; categories: readonly Category[] }) {
  const [filter, setFilter] = useState("all");
  const filters = [{ value: "all", label: "All" }, ...categories];
  const shown = filter === "all" ? products : products.filter((p) => p.category === filter);
  const labelFor = (value: string) => categories.find((c) => c.value === value)?.label ?? value;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">SHOP BY CATEGORY</span>
          <h2 className="text-4xl font-bold">Find your look</h2>
        </div>
        <div role="group" aria-label="Filter products" className="flex flex-wrap gap-2">
          {filters.map((f) => {
            const on = f.value === filter;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.value)}
                className={`h-11 cursor-pointer border px-5 text-sm font-medium transition-colors ${
                  on ? "border-gold bg-gold text-background" : "border-[#3a3320] text-foreground hover:border-gold"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="border border-line bg-panel px-6 py-12 text-center text-muted">
          {products.length === 0 ? "New pieces are arriving soon." : "Nothing in this category yet."}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
          {shown.map((p) => (
            <li key={p.id} className="flex flex-col border border-line bg-panel">
              <Link href={`/products/${p.slug}`} className="relative flex aspect-[3/4] items-center justify-center bg-[#1a1710]">
                {p.image ? (
                  <Image src={p.image.path} alt={p.image.alt} fill sizes="(max-width: 640px) 100vw, 300px" className="object-cover" />
                ) : (
                  <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true" className="text-gold opacity-60">
                    <path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z" />
                  </svg>
                )}
                {p.soldOut ? (
                  <span className="absolute left-3 top-3 bg-[#2a2618] px-2 py-1 text-[11px] font-semibold tracking-[0.1em] text-muted">SOLD OUT</span>
                ) : p.isNew ? (
                  <span className="absolute left-3 top-3 bg-gold px-2 py-1 text-[11px] font-semibold tracking-[0.1em] text-background">NEW</span>
                ) : null}
              </Link>
              <div className="flex flex-col gap-1.5 px-[18px] pb-5 pt-[18px]">
                <span className="text-xs tracking-[0.16em] text-[#9a927c] uppercase">{labelFor(p.category)}</span>
                <h3 className="text-xl font-medium">
                  <Link href={`/products/${p.slug}`} className="text-foreground hover:text-gold-light">
                    {p.name}
                  </Link>
                </h3>
                <div className="pt-2">
                  <AddToCart
                    productId={p.id}
                    productName={p.name}
                    priceLabel={p.priceLabel}
                    sizes={p.sizes}
                    prints={p.prints}
                    disabled={p.soldOut || p.price <= 0}
                    disabledLabel={p.soldOut ? "Sold out" : "Ask for price"}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
