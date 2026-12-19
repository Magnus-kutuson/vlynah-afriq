import { STATUS_LABELS, type OrderStatus } from "@/lib/order-status";

// Colours that say what the owner needs to do: gold = act now, green = done,
// red = a problem, grey = closed.
const STYLES: Record<OrderStatus, string> = {
  PAYMENT_TO_CHECK: "border-gold bg-gold/10 text-gold",
  NOT_RECEIVED: "border-[#e8a598]/70 text-[#e8a598]",
  PAID: "border-[#8fc79a]/70 text-[#a8dcb2]",
  SHIPPED: "border-[#3a3320] text-muted",
  CANCELLED: "border-[#3a3320] text-[#8c846e] line-through",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex w-fit items-center whitespace-nowrap border px-2.5 py-1 text-xs font-semibold tracking-[0.06em] ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
