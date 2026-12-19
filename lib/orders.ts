import "server-only";

import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isOrderStatus, type OrderStatus } from "@/lib/order-status";

export const ORDERS_TAG = "orders";

/**
 * The customer's recent order ids on this device (newest first). Lets them see
 * their confirmation page and upload a receipt later, without an account.
 */
export const RECENT_ORDERS_COOKIE = "vlynah_orders";

async function recentOrderIds(): Promise<string[]> {
  return ((await cookies()).get(RECENT_ORDERS_COOKIE)?.value ?? "").split(",").filter(Boolean).slice(0, 10);
}

export type CustomerOrderView = {
  number: number;
  status: OrderStatus;
  createdAt: Date;
  firstName: string;
  items: { name: string; size: string; print: string; quantity: number; unitPrice: number }[];
  deliveryName: string;
  deliveryFee: number;
  subtotal: number;
  total: number;
  paymentReference: string;
  hasReceipt: boolean;
};

/** An order placed on this device, for its confirmation page. Null if it isn't theirs. */
export async function getCustomerOrder(number: number): Promise<CustomerOrderView | null> {
  if (!Number.isInteger(number)) return null;
  const ids = await recentOrderIds();
  if (ids.length === 0) return null;
  const o = await db.order.findFirst({
    where: { number, id: { in: ids } },
    include: { items: true },
  });
  if (!o) return null;
  return {
    number: o.number,
    status: isOrderStatus(o.status) ? o.status : "PAYMENT_TO_CHECK",
    createdAt: o.createdAt,
    firstName: o.firstName,
    items: o.items.map(({ name, size, print, quantity, unitPrice }) => ({ name, size, print, quantity, unitPrice })),
    deliveryName: o.deliveryName,
    deliveryFee: o.deliveryFee,
    subtotal: o.subtotal,
    total: o.total,
    paymentReference: o.paymentReference,
    hasReceipt: Boolean(o.receiptPath),
  };
}
