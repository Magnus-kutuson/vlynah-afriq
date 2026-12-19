// Shared by server and browser code.
// Amounts are stored in the smallest currency unit (pesewas for GHS).

export const DEFAULT_CURRENCY = "GHS";

export function formatPrice(amount: number, currency: string = DEFAULT_CURRENCY): string {
  if (amount <= 0) return "Price on request";
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

/** Like formatPrice, but shows 0 as "Free" (for delivery fees and totals). */
export function formatAmount(amount: number, currency: string = DEFAULT_CURRENCY): string {
  if (amount === 0) return "Free";
  return formatPrice(amount, currency);
}

/** "650" or "650.50" typed by the admin → 65000 / 65050 pesewas. Returns null if invalid. */
export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[,\s]/g, "").replace(/^GH₵|^GHS/i, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}
