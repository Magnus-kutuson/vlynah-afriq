import "server-only";

import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isOrderStatus, type OrderStatus } from "@/lib/order-status";

// Data for the admin pages. Every function checks the admin is signed in,
// so these can never leak customer details to the public site.

export async function getOrderCounts() {
  await requireAdmin();
  const rows = await db.order.groupBy({ by: ["status"], _count: { _all: true } });
  const counts: Record<OrderStatus, number> = {
    PAYMENT_TO_CHECK: 0,
    PAID: 0,
    NOT_RECEIVED: 0,
    SHIPPED: 0,
    CANCELLED: 0,
  };
  for (const r of rows) if (isOrderStatus(r.status)) counts[r.status] = r._count._all;
  return counts;
}

export async function getAdminOrders(opts: { status?: OrderStatus; take?: number; skip?: number } = {}) {
  await requireAdmin();
  return db.order.findMany({
    where: opts.status ? { status: opts.status } : undefined,
    orderBy: { createdAt: "desc" },
    take: Math.min(opts.take ?? 50, 200),
    skip: opts.skip ?? 0,
    include: { items: true },
  });
}

export async function getAdminOrder(number: number) {
  await requireAdmin();
  if (!Number.isInteger(number)) return null;
  return db.order.findUnique({ where: { number }, include: { items: true } });
}

export async function getAdminProducts() {
  await requireAdmin();
  return db.product.findMany({
    orderBy: { createdAt: "desc" },
    include: { images: { orderBy: { position: "asc" } }, _count: { select: { orderItems: true } } },
  });
}

export async function getAdminProduct(id: string) {
  await requireAdmin();
  return db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } });
}

export async function getAdminSettings() {
  await requireAdmin();
  const [settings, delivery] = await Promise.all([
    db.shopSettings.findUnique({ where: { id: 1 } }),
    db.deliveryMethod.findMany({ orderBy: { position: "asc" } }),
  ]);
  return { settings, delivery };
}

/** Numbers for the dashboard: orders waiting on the owner, and this month's takings. */
export async function getAdminStats() {
  await requireAdmin();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [counts, sales, settings, activeDelivery] = await Promise.all([
    getOrderCounts(),
    // Money actually received this month: orders marked paid (or since shipped).
    db.order.aggregate({
      where: { status: { in: ["PAID", "SHIPPED"] }, paidAt: { gte: monthStart } },
      _sum: { total: true },
      _count: { _all: true },
    }),
    db.shopSettings.findUnique({ where: { id: 1 } }),
    db.deliveryMethod.count({ where: { isActive: true } }),
  ]);
  const bankComplete = Boolean(settings?.bankAccountName && settings?.bankName && settings?.bankAccountNumber);
  return {
    counts,
    salesThisMonth: sales._sum.total ?? 0,
    paidOrdersThisMonth: sales._count._all,
    monthName: now.toLocaleDateString("en-GH", { month: "long" }),
    currency: settings?.currency ?? "GHS",
    checkoutOpen: bankComplete && activeDelivery > 0,
    missing: [!bankComplete && "your bank details", activeDelivery === 0 && "a delivery option"].filter(Boolean).join(" and "),
  };
}
