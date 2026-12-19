// Shared by server and browser code.

export const ORDER_STATUSES = ["PAYMENT_TO_CHECK", "PAID", "NOT_RECEIVED", "SHIPPED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PAYMENT_TO_CHECK: "Payment to check",
  PAID: "Paid",
  NOT_RECEIVED: "Not received",
  SHIPPED: "Shipped",
  CANCELLED: "Cancelled",
};

/** Which status changes the admin is allowed to make. */
export const ALLOWED_CHANGES: Record<OrderStatus, OrderStatus[]> = {
  PAYMENT_TO_CHECK: ["PAID", "NOT_RECEIVED", "CANCELLED"],
  NOT_RECEIVED: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: [],
  CANCELLED: [],
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/** #VA-1042 */
export function orderLabel(number: number) {
  return `#VA-${number}`;
}
