import "server-only";

import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { splitList } from "@/lib/shop";

// The cart lives in a cookie as a short list of { product, size, print, quantity }.
// Prices are NEVER read from the cookie: they are always looked up in the
// database, so a customer can't change what they pay by editing the cookie.

const CART_COOKIE = "vlynah_cart";
export const MAX_LINES = 30;
export const MAX_QTY = 20;

const lineSchema = z.object({
  p: z.string().min(1).max(40), // product id
  s: z.string().max(20).default(""), // size
  r: z.string().max(40).default(""), // print
  q: z.number().int().min(1).max(MAX_QTY), // quantity
});
const cookieSchema = z.array(lineSchema).max(MAX_LINES);

export type CartLine = z.infer<typeof lineSchema>;

export async function readCartLines(): Promise<CartLine[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = cookieSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export async function writeCartLines(lines: CartLine[]) {
  const store = await cookies();
  if (lines.length === 0) {
    store.delete(CART_COOKIE);
    return;
  }
  store.set(CART_COOKIE, JSON.stringify(lines.slice(0, MAX_LINES)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export type CartItem = {
  index: number;
  productId: string;
  slug: string;
  name: string;
  size: string;
  print: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image: { path: string; alt: string } | null;
  /** Set when the item can't be bought as it is (removed, sold out, not enough stock). */
  problem: string | null;
};

export type Cart = { items: CartItem[]; count: number; subtotal: number; hasProblems: boolean };

/** The cart with current names and prices from the database. */
export async function getCart(): Promise<Cart> {
  const lines = await readCartLines();
  if (lines.length === 0) return { items: [], count: 0, subtotal: 0, hasProblems: false };

  const products = await db.product.findMany({
    where: { id: { in: [...new Set(lines.map((l) => l.p))] } },
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Stock is shared between lines of the same product (e.g. two sizes).
  const qtyByProduct = new Map<string, number>();
  for (const l of lines) qtyByProduct.set(l.p, (qtyByProduct.get(l.p) ?? 0) + l.q);

  const items: CartItem[] = lines.map((l, index) => {
    const p = byId.get(l.p);
    let problem: string | null = null;
    if (!p || !p.isPublished) problem = "No longer available";
    else if (p.price <= 0) problem = "Price not set yet — contact us to order";
    else if (p.stock !== null && p.stock === 0) problem = "Sold out";
    else if (p.stock !== null && (qtyByProduct.get(l.p) ?? 0) > p.stock) problem = `Only ${p.stock} left`;

    const unitPrice = p?.price ?? 0;
    return {
      index,
      productId: l.p,
      slug: p?.slug ?? "",
      name: p?.name ?? "Removed item",
      size: l.s,
      print: l.r,
      quantity: l.q,
      unitPrice,
      lineTotal: unitPrice * l.q,
      image: p?.images[0] ? { path: p.images[0].path, alt: p.images[0].alt || p.name } : null,
      problem,
    };
  });

  const ok = items.filter((i) => !i.problem);
  return {
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: ok.reduce((n, i) => n + i.lineTotal, 0),
    hasProblems: items.some((i) => i.problem),
  };
}

export async function getCartCount(): Promise<number> {
  const lines = await readCartLines();
  return lines.reduce((n, l) => n + l.q, 0);
}

/** Checks a size/print choice against what the product offers. Returns an error message or null. */
export function checkOptions(
  product: { sizes: string; prints: string },
  size: string,
  print: string,
): string | null {
  const sizes = splitList(product.sizes);
  const prints = splitList(product.prints);
  if (sizes.length > 0 && !sizes.includes(size)) return "Please choose a size.";
  if (sizes.length === 0 && size) return "This item has no sizes.";
  if (prints.length > 0 && !prints.includes(print)) return "Please choose a print.";
  if (prints.length === 0 && print) return "This item has no print options.";
  return null;
}
