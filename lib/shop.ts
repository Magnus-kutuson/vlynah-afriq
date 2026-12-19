import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { DEFAULT_CURRENCY } from "@/lib/money";

// Tags used to refresh cached shop data when the admin changes something.
export const PRODUCTS_TAG = "products";
export const SETTINGS_TAG = "shop-settings";
export const DELIVERY_TAG = "delivery-methods";

export const CATEGORIES = [
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "accessories", label: "Accessories" },
] as const;

export function splitList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export type ShopSettingsView = {
  currency: string;
  freeDeliveryOver: number | null;
  whatsappNumber: string;
};

/** Public shop settings (safe to show to anyone). */
export async function getShopSettings(): Promise<ShopSettingsView> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);

  const s = await db.shopSettings.findUnique({ where: { id: 1 } });
  return {
    currency: s?.currency ?? DEFAULT_CURRENCY,
    freeDeliveryOver: s?.freeDeliveryOver ?? null,
    whatsappNumber: s?.whatsappNumber ?? "",
  };
}

export type BankDetails = {
  accountName: string;
  bankName: string;
  accountNumber: string;
  whatsappNumber: string;
  isComplete: boolean;
};

/** The owner's bank details, shown to customers at checkout so they can pay by transfer. */
export async function getBankDetails(): Promise<BankDetails> {
  "use cache";
  cacheLife("hours");
  cacheTag(SETTINGS_TAG);

  const s = await db.shopSettings.findUnique({ where: { id: 1 } });
  const accountName = s?.bankAccountName ?? "";
  const bankName = s?.bankName ?? "";
  const accountNumber = s?.bankAccountNumber ?? "";
  return {
    accountName,
    bankName,
    accountNumber,
    whatsappNumber: s?.whatsappNumber ?? "",
    isComplete: Boolean(accountName && bankName && accountNumber),
  };
}

export type DeliveryOption = { id: string; name: string; note: string; fee: number };

export async function getDeliveryOptions(): Promise<DeliveryOption[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(DELIVERY_TAG);

  const methods = await db.deliveryMethod.findMany({
    where: { isActive: true },
    orderBy: { position: "asc" },
  });
  return methods.map(({ id, name, note, fee }) => ({ id, name, note, fee }));
}

export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  isNew: boolean;
  soldOut: boolean;
  sizes: string[];
  prints: string[];
  image: { path: string; alt: string } | null;
};

/** Published products for the home page, newest first. */
export async function getHomeProducts(limit = 8): Promise<ProductCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PRODUCTS_TAG);

  const products = await db.product.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });

  return products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    price: p.price,
    isNew: p.isNew,
    soldOut: p.stock === 0,
    sizes: splitList(p.sizes),
    prints: splitList(p.prints),
    image: p.images[0] ? { path: p.images[0].path, alt: p.images[0].alt || p.name } : null,
  }));
}
