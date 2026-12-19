"use server";

import { after } from "next/server";
import { sendNewOrderAlert, sendOrderReceivedEmail } from "@/lib/order-emails";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getCart, writeCartLines } from "@/lib/cart";
import { getCustomer } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { ORDERS_TAG, RECENT_ORDERS_COOKIE } from "@/lib/orders";
import { PRODUCTS_TAG } from "@/lib/shop";
import { clientIp, hit, waitMessage } from "@/lib/rate-limit";
import { deleteUpload, saveUpload } from "@/lib/uploads";

const checkoutSchema = z.object({
  email: z.email("Please enter a valid email address.").max(200),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter your phone / WhatsApp number.")
    .max(30)
    .regex(/^[+\d][\d\s()-]+$/, "Please enter a valid phone number."),
  firstName: z.string().trim().min(1, "Please enter your first name.").max(80),
  lastName: z.string().trim().min(1, "Please enter your last name.").max(80),
  street: z.string().trim().min(3, "Please enter your street address.").max(200),
  city: z.string().trim().min(1, "Please enter your city or town.").max(80),
  region: z.string().trim().min(1, "Please enter your region.").max(80),
  country: z.string().trim().min(2).max(80).default("Ghana"),
  deliveryMethodId: z.string().min(1, "Please choose a delivery method.").max(40),
  customerSaysPaid: z.literal("on", { error: "Please tick “I have made the transfer” once you've paid." }),
});

export type CheckoutState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Record<string, string>;
      values?: Record<string, string>;
      /** Their sign-in ended (e.g. it expired) while they were on the checkout page. */
      needsSignIn?: boolean;
    }
  | { status: "done"; orderNumber: number };

// The typed-in details, sent back with an error so the form can keep them
// (React clears a form after its action finishes).
const KEPT_FIELDS = ["email", "phone", "firstName", "lastName", "street", "city", "region", "country"] as const;

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const result = await submitOrder(formData);
  if (result.status !== "error") return result;
  const values: Record<string, string> = {};
  for (const key of KEPT_FIELDS) {
    const v = formData.get(key);
    if (typeof v === "string") values[key] = v.slice(0, 200);
  }
  return { ...result, values };
}

async function submitOrder(formData: FormData): Promise<CheckoutState> {
  // Only shoppers with an account can order. The checkout page sends others to sign in,
  // and this check makes sure the order code can't be called without one either.
  const customer = await getCustomer();
  if (!customer) {
    return { status: "error", message: "You're no longer signed in. Please sign in again to place your order.", needsSignIn: true };
  }

  if (!customer.emailConfirmed) {
    return { status: "error", message: "Please confirm your email first: click the link we emailed you, then try again." };
  }

  // Orders hold stock before they're paid for, so limit how many one account
  // can place, and how many can sit unpaid, so nobody can empty the shop.
  const wait = hit(`order:${customer.id}`, { max: 5, windowMinutes: 10 });
  if (wait) return { status: "error", message: waitMessage(wait) };
  const unpaid = await db.order.count({
    where: { customerId: customer.id, status: { in: ["PAYMENT_TO_CHECK", "NOT_RECEIVED"] } },
  });
  if (unpaid >= MAX_UNPAID_ORDERS) {
    return {
      status: "error",
      message: `You have ${unpaid} orders waiting for payment. Please pay for those (or contact us on WhatsApp) before placing another.`,
    };
  }

  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;

  // Recalculate everything from the database; never trust prices from the browser.
  const cart = await getCart();
  if (cart.items.length === 0) return { status: "error", message: "Your cart is empty." };
  if (cart.hasProblems) {
    return { status: "error", message: "Some items in your cart can't be ordered as they are. Please review your cart." };
  }

  const delivery = await db.deliveryMethod.findFirst({ where: { id: input.deliveryMethodId, isActive: true } });
  if (!delivery) return { status: "error", message: "Please choose a delivery method." };

  const settings = await db.shopSettings.findUnique({ where: { id: 1 } });
  if (!settings?.bankAccountNumber) {
    return { status: "error", message: "Online orders are paused right now. Please contact us on WhatsApp to order." };
  }

  const subtotal = cart.subtotal;
  const freeDelivery = settings.freeDeliveryOver != null && subtotal >= settings.freeDeliveryOver;
  const deliveryFee = freeDelivery ? 0 : delivery.fee;
  const total = subtotal + deliveryFee;

  // Optional receipt uploaded at checkout.
  let receiptName: string | null = null;
  const receipt = formData.get("receipt");
  if (receipt instanceof File && receipt.size > 0) {
    const saved = await saveUpload("receipts", receipt);
    if (!saved.ok) return { status: "error", message: saved.error, fieldErrors: { receipt: saved.error } };
    receiptName = saved.name;
  }

  let order: { id: string; number: number };
  try {
    order = await db.$transaction(async (tx) => {
      // Take the next order number.
      const s = await tx.shopSettings.update({
        where: { id: 1 },
        data: { nextOrderNumber: { increment: 1 } },
        select: { nextOrderNumber: true },
      });
      const number = s.nextOrderNumber - 1;

      // Reserve stock for items that have a stock count. The `gte` check makes
      // this fail safely if two customers buy the last one at the same time.
      const qtyByProduct = new Map<string, number>();
      for (const i of cart.items) qtyByProduct.set(i.productId, (qtyByProduct.get(i.productId) ?? 0) + i.quantity);
      for (const [productId, qty] of qtyByProduct) {
        const product = await tx.product.findUnique({ where: { id: productId }, select: { stock: true, name: true } });
        if (product?.stock != null) {
          const res = await tx.product.updateMany({
            where: { id: productId, stock: { gte: qty } },
            data: { stock: { decrement: qty } },
          });
          if (res.count === 0) throw new OutOfStockError(product.name);
        }
      }

      return tx.order.create({
        data: {
          number,
          customerId: customer.id,
          email: input.email,
          phone: input.phone,
          firstName: input.firstName,
          lastName: input.lastName,
          street: input.street,
          city: input.city,
          region: input.region,
          country: input.country,
          deliveryMethodId: delivery.id,
          deliveryName: delivery.name,
          deliveryFee,
          subtotal,
          total,
          paymentReference: `${input.firstName} ${input.lastName}`,
          customerSaysPaid: true,
          receiptPath: receiptName,
          items: {
            create: cart.items.map((i) => ({
              productId: i.productId,
              name: i.name,
              size: i.size,
              print: i.print,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
            })),
          },
        },
        select: { id: true, number: true },
      });
    });
  } catch (e) {
    // The order wasn't saved, so don't keep its receipt file.
    if (receiptName) await deleteUpload("receipts", receiptName);
    if (e instanceof OutOfStockError) {
      return { status: "error", message: `Sorry, ${e.productName} just sold out. Please update your cart.` };
    }
    throw e;
  }

  await writeCartLines([]);
  await rememberOrder(order.id);
  updateTag(ORDERS_TAG);
  updateTag(PRODUCTS_TAG); // stock may have changed

  // Emails go out after the shopper has been sent on, so they never slow checkout down.
  const placedId = order.id;
  after(async () => {
    await sendOrderReceivedEmail(placedId);
    await sendNewOrderAlert(placedId);
  });

  // Send them to the confirmation page, which has its own address they can reload.
  redirect(`/order/${order.number}`);
}

const MAX_UNPAID_ORDERS = 3;

class OutOfStockError extends Error {
  constructor(public productName: string) {
    super(`${productName} is out of stock`);
  }
}

async function rememberOrder(orderId: string) {
  const store = await cookies();
  const existing = (store.get(RECENT_ORDERS_COOKIE)?.value ?? "").split(",").filter(Boolean);
  const ids = [orderId, ...existing.filter((id) => id !== orderId)].slice(0, 10);
  store.set(RECENT_ORDERS_COOKIE, ids.join(","), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  });
}

export type ReceiptState = { status: "idle" } | { status: "error"; message: string } | { status: "done" };

/** Upload a receipt after ordering: for the signed-in shopper's own orders, or ones placed on this device. */
export async function uploadReceipt(_prev: ReceiptState, formData: FormData): Promise<ReceiptState> {
  const orderNumber = Number(formData.get("orderNumber"));
  const file = formData.get("receipt");
  if (!Number.isInteger(orderNumber) || !(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Please choose your receipt file." };
  }

  const wait = hit(`receipt-ip:${await clientIp()}`, { max: 10, windowMinutes: 10 });
  if (wait) return { status: "error", message: waitMessage(wait) };

  const recent = ((await cookies()).get(RECENT_ORDERS_COOKIE)?.value ?? "").split(",").filter(Boolean);
  const customer = await getCustomer();
  const order = await db.order.findFirst({
    where: { number: orderNumber, OR: [{ id: { in: recent } }, ...(customer ? [{ customerId: customer.id }] : [])] },
  });
  if (!order) return { status: "error", message: "We couldn't find that order. Please sign in, or send your receipt on WhatsApp." };
  if (order.status !== "PAYMENT_TO_CHECK" && order.status !== "NOT_RECEIVED") {
    return { status: "error", message: "This order's payment has already been checked." };
  }

  const saved = await saveUpload("receipts", file);
  if (!saved.ok) return { status: "error", message: saved.error };

  await db.order.update({ where: { id: order.id }, data: { receiptPath: saved.name } });
  // A new receipt replaces the old one; remove the old file so uploads can't pile up.
  if (order.receiptPath && order.receiptPath !== saved.name) await deleteUpload("receipts", order.receiptPath);
  updateTag(ORDERS_TAG);
  return { status: "done" };
}
