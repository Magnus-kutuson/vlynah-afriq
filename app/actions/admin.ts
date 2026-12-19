"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { sendOrderPaidEmail, sendOrderShippedEmail } from "@/lib/order-emails";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseAmount } from "@/lib/money";
import { ALLOWED_CHANGES, isOrderStatus, type OrderStatus } from "@/lib/order-status";
import { ORDERS_TAG } from "@/lib/orders";
import { DELIVERY_TAG, PRODUCTS_TAG, SETTINGS_TAG } from "@/lib/shop";
import { deleteUpload, productImagePath, saveUpload } from "@/lib/uploads";

// Every action here starts with requireAdmin(): server actions can be called
// directly by anyone, so checking only on the page is not enough.

export type AdminResult = { ok: true; message?: string; id?: string } | { ok: false; error: string };

// ─── Orders ─────────────────────────────────────────────────────────────────

const orderIdSchema = z.string().min(1).max(40);

async function changeStatus(orderId: string, to: OrderStatus, note?: string): Promise<AdminResult> {
  await requireAdmin();
  if (!orderIdSchema.safeParse(orderId).success) return { ok: false, error: "Order not found." };

  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || !isOrderStatus(order.status)) return { ok: false, error: "Order not found." };
  if (!ALLOWED_CHANGES[order.status].includes(to)) {
    return { ok: false, error: `This order can't be changed from ${order.status} to ${to}.` };
  }

  const now = new Date();
  await db.$transaction(async (tx) => {
    // The update only happens if nobody else changed the order in the meantime.
    const res = await tx.order.updateMany({
      where: { id: orderId, status: order.status },
      data: {
        status: to,
        ...(to === "PAID" ? { paidAt: now } : {}),
        ...(to === "SHIPPED" ? { shippedAt: now } : {}),
        ...(note !== undefined ? { adminNote: note } : {}),
      },
    });
    if (res.count === 0) throw new Error("Order changed by someone else; reload and try again.");

    // A cancelled order gives its reserved stock back.
    if (to === "CANCELLED") {
      for (const item of order.items) {
        if (!item.productId) continue;
        await tx.product.updateMany({
          where: { id: item.productId, stock: { not: null } },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
  });

  updateTag(ORDERS_TAG);
  if (to === "CANCELLED") updateTag(PRODUCTS_TAG);

  // Let the shopper know, after the admin's page has updated.
  if (to === "PAID") after(() => sendOrderPaidEmail(orderId));
  if (to === "SHIPPED") after(() => sendOrderShippedEmail(orderId));
  return { ok: true, message: to === "PAID" || to === "SHIPPED" ? "The customer has been emailed." : undefined };
}

export async function markOrderPaid(orderId: string) {
  return changeStatus(orderId, "PAID");
}

export async function markOrderNotReceived(orderId: string, note = "") {
  return changeStatus(orderId, "NOT_RECEIVED", z.string().max(500).catch("").parse(note));
}

export async function markOrderShipped(orderId: string) {
  return changeStatus(orderId, "SHIPPED");
}

export async function cancelOrder(orderId: string, note = "") {
  return changeStatus(orderId, "CANCELLED", z.string().max(500).catch("").parse(note));
}

export async function saveOrderNote(orderId: string, note: string): Promise<AdminResult> {
  await requireAdmin();
  const parsed = z.string().max(500).safeParse(note);
  if (!parsed.success || !orderIdSchema.safeParse(orderId).success) return { ok: false, error: "Note is too long." };
  await db.order.update({ where: { id: orderId }, data: { adminNote: parsed.data } });
  updateTag(ORDERS_TAG);
  return { ok: true };
}

// ─── Products ───────────────────────────────────────────────────────────────

const list = (max: number) =>
  z
    .string()
    .max(500)
    .default("")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, max)
        .join(","),
    );

const productSchema = z.object({
  name: z.string().trim().min(2, "Please enter a product name.").max(120),
  category: z.enum(["women", "men", "accessories"], { error: "Please choose a category." }),
  description: z.string().trim().max(2000).default(""),
  price: z.string().transform((v, ctx) => {
    const amount = parseAmount(v);
    if (amount === null || amount > 100_000_000) {
      ctx.addIssue({ code: "custom", message: "Please enter a price like 650 or 650.50." });
      return z.NEVER;
    }
    return amount;
  }),
  stock: z
    .string()
    .trim()
    .default("")
    .transform((v, ctx) => {
      if (v === "") return null; // made to order
      if (!/^\d{1,6}$/.test(v)) {
        ctx.addIssue({ code: "custom", message: "Stock must be a whole number, or empty for made to order." });
        return z.NEVER;
      }
      return Number(v);
    }),
  sizes: list(15),
  prints: list(15),
  isNew: z.literal("on").optional().transform(Boolean),
  isPublished: z.literal("on").optional().transform(Boolean),
});

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_-]+/g, "-")
      .slice(0, 60) || "product"
  );
}

async function uniqueSlug(name: string, exceptId?: string) {
  const base = slugify(name);
  for (let n = 1; n < 100; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await db.product.findUnique({ where: { slug }, select: { id: true } });
    if (!taken || taken.id === exceptId) return slug;
  }
  return `${base}-${Date.now()}`;
}

function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Please check the form.";
}

/** Saves new photos from the form's "images" field. Returns stored names or an error. */
async function savePhotos(formData: FormData): Promise<{ ok: true; names: string[] } | { ok: false; error: string }> {
  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 4) return { ok: false, error: "Please add at most 4 photos at a time." };
  const names: string[] = [];
  for (const file of files) {
    const saved = await saveUpload("products", file);
    if (!saved.ok) {
      for (const n of names) await deleteUpload("products", n);
      return { ok: false, error: `${file.name}: ${saved.error}` };
    }
    names.push(saved.name);
  }
  return { ok: true, names };
}

export async function createProduct(_prev: AdminResult | null, formData: FormData): Promise<AdminResult> {
  await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const photos = await savePhotos(formData);
  if (!photos.ok) return photos;

  const data = parsed.data;
  const product = await db.product.create({
    data: {
      ...data,
      slug: await uniqueSlug(data.name),
      images: {
        create: photos.names.map((name, position) => ({ path: productImagePath(name), alt: data.name, position })),
      },
    },
  });

  updateTag(PRODUCTS_TAG);
  return { ok: true, id: product.id, message: data.isPublished ? "Product published." : "Product saved as a draft." };
}

export async function updateProduct(
  productId: string,
  _prev: AdminResult | null,
  formData: FormData,
): Promise<AdminResult> {
  await requireAdmin();
  const existing = await db.product.findUnique({ where: { id: productId }, include: { images: true } });
  if (!existing) return { ok: false, error: "Product not found." };

  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  // Photos ticked for removal.
  const removeIds = new Set(formData.getAll("removeImage").map(String));
  const toRemove = existing.images.filter((img) => removeIds.has(img.id));

  const photos = await savePhotos(formData);
  if (!photos.ok) return photos;

  const data = parsed.data;
  const startPosition = Math.max(-1, ...existing.images.map((i) => i.position)) + 1;
  await db.$transaction([
    db.productImage.deleteMany({ where: { id: { in: toRemove.map((i) => i.id) }, productId } }),
    db.product.update({
      where: { id: productId },
      data: {
        ...data,
        slug: data.name === existing.name ? existing.slug : await uniqueSlug(data.name, productId),
        images: {
          create: photos.names.map((name, i) => ({
            path: productImagePath(name),
            alt: data.name,
            position: startPosition + i,
          })),
        },
      },
    }),
  ]);

  // Remove the old files only after the database change has succeeded.
  for (const img of toRemove) {
    const name = img.path.startsWith("/media/products/") ? img.path.slice("/media/products/".length) : null;
    if (name) await deleteUpload("products", name);
  }

  updateTag(PRODUCTS_TAG);
  return { ok: true, id: productId, message: "Changes saved." };
}

/**
 * Deletes a product. If it has ever been ordered, it is hidden instead,
 * so past orders keep their link to it.
 */
export async function deleteProduct(productId: string): Promise<AdminResult> {
  await requireAdmin();
  const product = await db.product.findUnique({
    where: { id: productId },
    include: { images: true, _count: { select: { orderItems: true } } },
  });
  if (!product) return { ok: false, error: "Product not found." };

  if (product._count.orderItems > 0) {
    await db.product.update({ where: { id: productId }, data: { isPublished: false } });
    updateTag(PRODUCTS_TAG);
    return { ok: true, message: "This product has orders, so it was hidden from the shop instead of deleted." };
  }

  await db.product.delete({ where: { id: productId } });
  for (const img of product.images) {
    const name = img.path.startsWith("/media/products/") ? img.path.slice("/media/products/".length) : null;
    if (name) await deleteUpload("products", name);
  }
  updateTag(PRODUCTS_TAG);
  return { ok: true, message: "Product deleted." };
}

export async function setProductPublished(productId: string, isPublished: boolean): Promise<AdminResult> {
  await requireAdmin();
  const res = await db.product.updateMany({ where: { id: productId }, data: { isPublished: Boolean(isPublished) } });
  if (res.count === 0) return { ok: false, error: "Product not found." };
  updateTag(PRODUCTS_TAG);
  return { ok: true };
}

// ─── Shop settings ──────────────────────────────────────────────────────────

const optionalAmount = z
  .string()
  .trim()
  .default("")
  .transform((v, ctx) => {
    if (v === "") return null;
    const amount = parseAmount(v);
    if (amount === null) {
      ctx.addIssue({ code: "custom", message: "Please enter an amount like 1000 or 1000.50." });
      return z.NEVER;
    }
    return amount;
  });

const settingsSchema = z.object({
  bankAccountName: z.string().trim().max(120).default(""),
  bankName: z.string().trim().max(120).default(""),
  bankAccountNumber: z
    .string()
    .trim()
    .max(40)
    .regex(/^[\d\s-]*$/, "The account number should only contain digits.")
    .default(""),
  whatsappNumber: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s()-]*$/, "Please enter a valid WhatsApp number.")
    .default(""),
  currency: z.enum(["GHS"]).default("GHS"),
  freeDeliveryOver: optionalAmount,
});

export async function updateSettings(_prev: AdminResult | null, formData: FormData): Promise<AdminResult> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  await db.shopSettings.upsert({ where: { id: 1 }, update: parsed.data, create: { id: 1, ...parsed.data } });
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Settings saved." };
}

const deliverySchema = z.object({
  name: z.string().trim().min(2, "Please name the delivery option.").max(80),
  note: z.string().trim().max(200).default(""),
  fee: z.string().transform((v, ctx) => {
    const amount = v.trim() === "" ? 0 : parseAmount(v);
    if (amount === null) {
      ctx.addIssue({ code: "custom", message: "Please enter a fee like 40 or 0 for free." });
      return z.NEVER;
    }
    return amount;
  }),
  isActive: z.literal("on").optional().transform(Boolean),
});

/** Creates a delivery option, or updates one when `id` is given. */
export async function saveDeliveryMethod(
  id: string | null,
  _prev: AdminResult | null,
  formData: FormData,
): Promise<AdminResult> {
  await requireAdmin();
  const parsed = deliverySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  if (id) {
    const res = await db.deliveryMethod.updateMany({ where: { id }, data: parsed.data });
    if (res.count === 0) return { ok: false, error: "Delivery option not found." };
  } else {
    const last = await db.deliveryMethod.aggregate({ _max: { position: true } });
    await db.deliveryMethod.create({ data: { ...parsed.data, position: (last._max.position ?? -1) + 1 } });
  }
  updateTag(DELIVERY_TAG);
  return { ok: true, message: "Delivery option saved." };
}

export async function deleteDeliveryMethod(id: string): Promise<AdminResult> {
  await requireAdmin();
  // Past orders keep the delivery name and fee they were placed with.
  const res = await db.deliveryMethod.deleteMany({ where: { id: z.string().max(40).parse(id) } });
  if (res.count === 0) return { ok: false, error: "Delivery option not found." };
  updateTag(DELIVERY_TAG);
  return { ok: true, message: "Delivery option removed." };
}
