import "server-only";

import { db } from "@/lib/db";
import { escapeHtml as e, sendEmailSafely, siteUrl } from "@/lib/email";
import { formatAmount, formatPrice } from "@/lib/money";
import { orderLabel } from "@/lib/order-status";

// The emails sent about an order. Each one loads the order fresh and never
// throws: a failed email is logged, and the order carries on as normal.

async function loadOrder(orderId: string) {
  const [order, settings] = await Promise.all([
    db.order.findUnique({ where: { id: orderId }, include: { items: true, customer: { select: { email: true } } } }),
    db.shopSettings.findUnique({ where: { id: 1 } }),
  ]);
  return order ? { order, settings, currency: settings?.currency ?? "GHS" } : null;
}

/**
 * Shopper emails go to the email of the account that placed the order, not
 * whatever was typed at checkout, so the shop can't be made to email strangers.
 */
function shopperEmail(order: { email: string; customer: { email: string } | null }) {
  return order.customer?.email ?? order.email;
}

type Loaded = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

/** To the shopper, straight after checkout: what they ordered and where to pay. */
export async function sendOrderReceivedEmail(orderId: string) {
  const data = await loadOrder(orderId);
  if (!data) return;
  const { order, settings, currency } = data;
  const label = orderLabel(order.number);
  const link = `${siteUrl()}/order/${order.number}`;
  const bank = settings?.bankAccountNumber
    ? [
        ["Account name", settings.bankAccountName],
        ["Bank / service", settings.bankName],
        ["Account number", settings.bankAccountNumber],
        ["Amount", formatAmount(order.total, currency)],
        ["Reference", order.paymentReference],
      ]
    : null;

  const paid = order.receiptPath ? "We have your payment receipt and will confirm once the money arrives." : "Please pay by bank transfer and upload your receipt on your order page.";

  await sendEmailSafely({
    to: shopperEmail(order),
    subject: `We've received your order ${label}`,
    text: [
      `Hello ${order.firstName},`,
      "",
      `Thank you for shopping with Vlynah Afriq. We've received your order ${label}.`,
      paid,
      "",
      itemsText(data),
      ...(bank ? ["", "Pay into:", ...bank.map(([k, v]) => `${k}: ${v}`)] : []),
      "",
      `See your order: ${link}`,
      "",
      "Vlynah Afriq · Tailored to your taste",
    ].join("\n"),
    html: layout(
      `We've received your order ${label}`,
      `<p>Hello ${e(order.firstName)},</p>
       <p>Thank you for shopping with Vlynah Afriq. We've received your order <strong>${e(label)}</strong>.</p>
       <p>${e(paid)}</p>
       ${itemsHtml(data)}
       ${bank ? `<h2 style="${H2}">Pay into</h2>${table(bank)}` : ""}
       ${button("See your order", link)}`,
    ),
  });
}

/** To every admin: a new order needs its payment checked. */
export async function sendNewOrderAlert(orderId: string) {
  const data = await loadOrder(orderId);
  if (!data) return;
  const { order, currency } = data;
  const admins = await db.adminUser.findMany({ select: { email: true } });
  const label = orderLabel(order.number);
  const link = `${siteUrl()}/admin/orders/${order.number}`;
  const summary = `${order.firstName} ${order.lastName} ordered ${formatAmount(order.total, currency)}${order.receiptPath ? " and uploaded a receipt" : ""}.`;

  for (const admin of admins) {
    await sendEmailSafely({
      to: admin.email,
      subject: `New order ${label}: ${formatAmount(order.total, currency)} to check`,
      text: [summary, "", itemsText(data), "", `Check the payment: ${link}`].join("\n"),
      html: layout(
        `New order ${label}`,
        `<p>${e(summary)}</p>
         <p>Check your bank statement for <strong>${e(formatAmount(order.total, currency))}</strong> with the reference <strong>${e(order.paymentReference)}</strong>.</p>
         ${itemsHtml(data)}
         ${button("Check the payment", link)}`,
      ),
    });
  }
}

/** To the shopper, when the owner confirms the money arrived. */
export async function sendOrderPaidEmail(orderId: string) {
  const data = await loadOrder(orderId);
  if (!data) return;
  const { order, currency } = data;
  const label = orderLabel(order.number);
  const link = `${siteUrl()}/order/${order.number}`;
  await sendEmailSafely({
    to: shopperEmail(order),
    subject: `Payment confirmed for ${label}`,
    text: `Hello ${order.firstName},\n\nWe've received your payment of ${formatAmount(order.total, currency)} for order ${label}. We're getting it ready and will email you when it's on its way.\n\nSee your order: ${link}\n\nVlynah Afriq · Tailored to your taste`,
    html: layout(
      `Payment confirmed`,
      `<p>Hello ${e(order.firstName)},</p>
       <p>We've received your payment of <strong>${e(formatAmount(order.total, currency))}</strong> for order <strong>${e(label)}</strong>. We're getting it ready and will email you when it's on its way.</p>
       ${button("See your order", link)}`,
    ),
  });
}

/** To the shopper, when the order is sent. */
export async function sendOrderShippedEmail(orderId: string) {
  const data = await loadOrder(orderId);
  if (!data) return;
  const { order } = data;
  const label = orderLabel(order.number);
  const link = `${siteUrl()}/order/${order.number}`;
  const where = `${order.street}, ${order.city}, ${order.region}`;
  await sendEmailSafely({
    to: shopperEmail(order),
    subject: `Your order ${label} is on its way`,
    text: `Hello ${order.firstName},\n\nYour order ${label} has been sent by ${order.deliveryName} to ${where}.\n\nSee your order: ${link}\n\nThank you for shopping with Vlynah Afriq.`,
    html: layout(
      `Your order is on its way`,
      `<p>Hello ${e(order.firstName)},</p>
       <p>Your order <strong>${e(label)}</strong> has been sent by ${e(order.deliveryName)} to ${e(where)}.</p>
       <p>Thank you for shopping with Vlynah Afriq.</p>
       ${button("See your order", link)}`,
    ),
  });
}

// ─── Building blocks ────────────────────────────────────────────────────────

const H2 = "font-size:13px;letter-spacing:2px;color:#9a927c;margin:28px 0 10px;font-weight:600;text-transform:uppercase";

function itemLines({ order, currency }: Loaded) {
  return order.items.map((i) => ({
    name: `${i.quantity} × ${i.name}`,
    detail: [i.size && `Size ${i.size}`, i.print].filter(Boolean).join(" · "),
    price: formatPrice(i.unitPrice * i.quantity, currency),
  }));
}

function itemsText(data: Loaded) {
  const { order, currency } = data;
  return [
    ...itemLines(data).map((l) => `${l.name}${l.detail ? ` (${l.detail})` : ""}: ${l.price}`),
    `Delivery (${order.deliveryName}): ${formatAmount(order.deliveryFee, currency)}`,
    `Total: ${formatAmount(order.total, currency)}`,
  ].join("\n");
}

function itemsHtml(data: Loaded) {
  const { order, currency } = data;
  const rows = itemLines(data)
    .map(
      (l) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #2a2618">${e(l.name)}${l.detail ? `<br><span style="color:#9a927c;font-size:13px">${e(l.detail)}</span>` : ""}</td><td style="padding:8px 0;border-bottom:1px solid #2a2618;text-align:right;white-space:nowrap">${e(l.price)}</td></tr>`,
    )
    .join("");
  return `<h2 style="${H2}">Your items</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px">${rows}
      <tr><td style="padding:8px 0;color:#bdb6a3">Delivery (${e(order.deliveryName)})</td><td style="padding:8px 0;text-align:right;color:#bdb6a3">${e(formatAmount(order.deliveryFee, currency))}</td></tr>
      <tr><td style="padding:8px 0;font-weight:bold;color:#d4af37">Total</td><td style="padding:8px 0;text-align:right;font-weight:bold;color:#d4af37">${e(formatAmount(order.total, currency))}</td></tr>
    </table>`;
}

function table(rows: string[][]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="border:1px solid #d4af37;padding:14px 18px;font-size:15px;width:100%">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#9a927c">${e(k)}</td><td style="padding:4px 0;font-weight:bold">${e(v)}</td></tr>`)
    .join("")}</table>`;
}

function button(label: string, href: string) {
  return `<p style="margin:28px 0 0"><a href="${e(href)}" style="display:inline-block;background:#d4af37;color:#0b0b0b;padding:13px 24px;font-weight:bold;text-decoration:none">${e(label)}</a></p>`;
}

/** Black-and-gold email frame. Inline styles, because many email apps ignore <style>. */
function layout(title: string, body: string) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#0b0b0b">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0b"><tr><td align="center" style="padding:28px 14px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#141210;border:1px solid #2a2618;color:#f5f1e6;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55">
      <tr><td style="padding:26px 30px 18px;border-bottom:1px solid #d4af37;text-align:center">
        <div style="font-size:11px;letter-spacing:4px;color:#bdb6a3">THE HOUSE OF</div>
        <div style="font-family:Georgia,serif;font-size:26px;letter-spacing:6px;color:#d4af37">VLYNAH</div>
        <div style="font-size:11px;letter-spacing:6px;color:#d4af37">AFRIQ</div>
      </td></tr>
      <tr><td style="padding:28px 30px">
        <h1 style="font-size:22px;margin:0 0 18px;color:#f5f1e6">${e(title)}</h1>
        ${body}
      </td></tr>
      <tr><td style="padding:18px 30px;border-top:1px solid #2a2618;color:#8c846e;font-size:12px;text-align:center">
        Vlynah Afriq · Tailored to your taste<br>Instagram @Vlynah_Afriq · TikTok @Vlynah
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}
