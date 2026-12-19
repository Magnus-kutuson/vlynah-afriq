"use server";

import { z } from "zod";
import { checkOptions, MAX_LINES, MAX_QTY, readCartLines, writeCartLines } from "@/lib/cart";
import { db } from "@/lib/db";

export type CartActionResult = { ok: true; count: number } | { ok: false; error: string };

const addSchema = z.object({
  productId: z.string().min(1).max(40),
  size: z.string().max(20).default(""),
  print: z.string().max(40).default(""),
  quantity: z.coerce.number().int().min(1).max(MAX_QTY).default(1),
});

export async function addToCart(input: {
  productId: string;
  size?: string;
  print?: string;
  quantity?: number;
}): Promise<CartActionResult> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Something went wrong. Please try again." };
  const { productId, size, print, quantity } = parsed.data;

  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product || !product.isPublished) return { ok: false, error: "This item is no longer available." };
  if (product.price <= 0) return { ok: false, error: "This item's price isn't set yet. Please contact us to order." };

  const optionError = checkOptions(product, size, print);
  if (optionError) return { ok: false, error: optionError };

  const lines = await readCartLines();
  const existing = lines.find((l) => l.p === productId && l.s === size && l.r === print);
  const inCartForProduct = lines.filter((l) => l.p === productId).reduce((n, l) => n + l.q, 0);

  if (product.stock !== null && inCartForProduct + quantity > product.stock) {
    return {
      ok: false,
      error: product.stock === 0 ? "Sorry, this item is sold out." : `Sorry, only ${product.stock} available.`,
    };
  }

  if (existing) {
    existing.q = Math.min(MAX_QTY, existing.q + quantity);
  } else {
    if (lines.length >= MAX_LINES) return { ok: false, error: "Your cart is full." };
    lines.push({ p: productId, s: size, r: print, q: quantity });
  }

  await writeCartLines(lines);
  return { ok: true, count: lines.reduce((n, l) => n + l.q, 0) };
}

const indexSchema = z.coerce.number().int().min(0).max(MAX_LINES);

export async function updateCartQuantity(index: number, quantity: number): Promise<CartActionResult> {
  const i = indexSchema.safeParse(index);
  const q = z.coerce.number().int().min(0).max(MAX_QTY).safeParse(quantity);
  if (!i.success || !q.success) return { ok: false, error: "Something went wrong. Please try again." };

  const lines = await readCartLines();
  if (!lines[i.data]) return { ok: false, error: "That item is no longer in your cart." };

  if (q.data === 0) {
    lines.splice(i.data, 1);
  } else {
    const line = lines[i.data];
    const product = await db.product.findUnique({ where: { id: line.p }, select: { stock: true } });
    const otherLines = lines.filter((l, n) => n !== i.data && l.p === line.p).reduce((n, l) => n + l.q, 0);
    if (product?.stock != null && otherLines + q.data > product.stock) {
      return { ok: false, error: `Sorry, only ${product.stock} available.` };
    }
    line.q = q.data;
  }

  await writeCartLines(lines);
  return { ok: true, count: lines.reduce((n, l) => n + l.q, 0) };
}

export async function removeFromCart(index: number): Promise<CartActionResult> {
  return updateCartQuantity(index, 0);
}
