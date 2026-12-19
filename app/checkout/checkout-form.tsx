"use client";

import Link from "next/link";
import { useActionState, useState, type ComponentProps, type ReactNode } from "react";
import { placeOrder, type CheckoutState } from "@/app/actions/checkout";
import { ItemThumb } from "@/components/checkout-header";
import { formatAmount, formatPrice } from "@/lib/money";
import { Spinner } from "@/components/spinner";

type Props = {
  currency: string;
  subtotal: number;
  freeDeliveryOver: number | null;
  lines: { key: string; name: string; options: string; quantity: number; lineTotal: number; image: { path: string; alt: string } | null }[];
  delivery: { id: string; name: string; note: string; fee: number }[];
  bank: { accountName: string; bankName: string; accountNumber: string; whatsappNumber: string };
  prefill: { email: string; firstName: string; lastName: string };
};

const initial: CheckoutState = { status: "idle" };

const inputClass =
  "h-12 w-full border border-[#3a3320] bg-background px-3.5 text-[15px] text-foreground placeholder:text-[#6f6853] focus:border-gold focus:outline-none aria-[invalid=true]:border-[#e8a598]";

export function CheckoutForm({ currency, subtotal, freeDeliveryOver, lines, delivery, bank, prefill }: Props) {
  const [state, formAction, pending] = useActionState(placeOrder, initial);
  const [deliveryId, setDeliveryId] = useState(delivery[0]?.id ?? "");
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState(false);

  // For display only: the server works out the real total again when the order is placed.
  const chosen = delivery.find((d) => d.id === deliveryId) ?? delivery[0];
  const freeDelivery = freeDeliveryOver != null && subtotal >= freeDeliveryOver;
  const deliveryFee = freeDelivery ? 0 : (chosen?.fee ?? 0);
  const total = subtotal + deliveryFee;

  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const formError = state.status === "error" ? state.message : null;
  // What they typed, sent back by the server after an error (React clears the form otherwise).
  const v = state.status === "error" ? (state.values ?? {}) : {};

  async function copyAccountNumber() {
    try {
      await navigator.clipboard.writeText(bank.accountNumber.replace(/\s/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <form action={formAction} className="flex flex-wrap items-start gap-8" noValidate>
      <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-8">
        <Section number={1} title="Contact">
          <Row>
            <TextField name="email" label="Email" type="email" autoComplete="email" defaultValue={v.email ?? prefill.email} error={errors.email} placeholder="you@example.com" />
            <TextField name="phone" label="Phone / WhatsApp" type="tel" autoComplete="tel" defaultValue={v.phone} error={errors.phone} placeholder="+233 20 000 0000" />
          </Row>
        </Section>

        <Section number={2} title="Delivery address">
          <Row>
            <TextField name="firstName" label="First name" autoComplete="given-name" defaultValue={v.firstName ?? prefill.firstName} error={errors.firstName} />
            <TextField name="lastName" label="Last name" autoComplete="family-name" defaultValue={v.lastName ?? prefill.lastName} error={errors.lastName} />
          </Row>
          <TextField name="street" label="Street address" autoComplete="street-address" defaultValue={v.street} error={errors.street} placeholder="House number, street, area" />
          <Row>
            <TextField name="city" label="City / Town" autoComplete="address-level2" defaultValue={v.city} error={errors.city} />
            <TextField name="region" label="Region" autoComplete="address-level1" defaultValue={v.region} error={errors.region} placeholder="e.g. Greater Accra" />
            <label className="flex min-w-0 flex-1 basis-40 flex-col gap-1.5 text-[13px] text-muted">
              Country
              <select name="country" defaultValue="Ghana" autoComplete="country-name" className={inputClass}>
                <option>Ghana</option>
              </select>
            </label>
          </Row>
        </Section>

        <Section number={3} title="Delivery method">
          <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Delivery method">
            {delivery.map((d) => {
              const on = d.id === deliveryId;
              return (
                <label
                  key={d.id}
                  className={`flex min-h-16 cursor-pointer items-center justify-between gap-4 border px-4 py-3 ${on ? "border-gold bg-[#1a1710]" : "border-[#3a3320] hover:border-gold"}`}
                >
                  <span className="flex items-center gap-3">
                    <input type="radio" name="deliveryMethodId" value={d.id} checked={on} onChange={() => setDeliveryId(d.id)} className="size-5 accent-gold" />
                    <span className="flex flex-col">
                      <span className="font-semibold">{d.name}</span>
                      {d.note && <span className="text-sm text-muted">{d.note}</span>}
                    </span>
                  </span>
                  <span className="font-semibold text-gold">{freeDelivery ? "Free" : formatAmount(d.fee, currency)}</span>
                </label>
              );
            })}
          </div>
          {freeDelivery && <p className="text-sm text-gold">Your order qualifies for free delivery.</p>}
        </Section>

        <Section number={4} title="Pay by bank transfer">
          <p className="leading-relaxed text-muted">
            Pay straight into our account from your bank or mobile banking app. No card details are needed and no payment company is involved.
          </p>
          <div className="flex flex-col gap-4 border border-gold/60 bg-[#14110a] p-5">
            <span className="text-xs font-semibold tracking-[0.2em] text-gold">TRANSFER TO</span>
            <div className="flex flex-wrap gap-x-10 gap-y-3">
              <Detail label="Account name" value={bank.accountName} />
              <Detail label="Bank" value={bank.bankName} />
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Detail label="Account number" value={bank.accountNumber} large />
              <button
                type="button"
                onClick={copyAccountNumber}
                className="h-10 cursor-pointer border border-gold px-4 text-[13px] font-semibold text-gold hover:bg-gold hover:text-background"
              >
                {copied ? "Copied ✓" : "Copy number"}
              </button>
            </div>
            <div className="flex flex-wrap gap-x-10 gap-y-3 border-t border-line pt-4">
              <Detail label="Amount to send" value={formatPrice(total, currency)} large gold />
              <Detail label="Payment reference" value="Your full name" />
            </div>
          </div>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 leading-relaxed text-muted">
            <li>Send the exact amount above to this account.</li>
            <li>Use your full name as the payment reference.</li>
            <li>
              Upload your receipt below{bank.whatsappNumber ? `, or send it on WhatsApp to ${bank.whatsappNumber}` : ""}. You can also upload it after ordering.
            </li>
          </ol>
          <label className="flex flex-col gap-1.5 text-[13px] text-muted">
            Payment receipt (screenshot or PDF, up to 5 MB) — optional
            <input
              name="receipt"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              aria-invalid={Boolean(errors.receipt)}
              className="border border-dashed border-[#3a3320] bg-background p-3 text-sm text-foreground file:mr-3 file:cursor-pointer file:border-0 file:bg-gold file:px-3 file:py-1.5 file:font-semibold file:text-background"
            />
            {errors.receipt && <span className="text-[#e8a598]">{errors.receipt}</span>}
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input name="customerSaysPaid" type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="size-5 accent-gold" />I have made the transfer
          </label>
          {errors.customerSaysPaid && <span className="text-sm text-[#e8a598]">{errors.customerSaysPaid}</span>}
        </Section>
      </div>

      <aside aria-labelledby="your-order" className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 border border-line bg-panel p-6 lg:sticky lg:top-6 lg:max-w-[400px]">
        <h2 id="your-order" className="text-xl font-semibold">
          Your order
        </h2>
        <ul className="flex flex-col gap-3">
          {lines.map((l) => (
            <li key={l.key} className="flex items-center gap-3">
              <ItemThumb image={l.image} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">
                  {l.name}
                  {l.quantity > 1 && <span className="text-muted"> × {l.quantity}</span>}
                </span>
                {l.options && <span className="text-sm text-muted">{l.options}</span>}
              </span>
              <span className="font-semibold">{formatPrice(l.lineTotal, currency)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 border-t border-line pt-4 text-muted">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="text-foreground">{formatPrice(subtotal, currency)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Delivery{chosen ? ` (${chosen.name})` : ""}</span>
            <span className="text-foreground">{formatAmount(deliveryFee, currency)}</span>
          </div>
        </div>
        <div className="flex justify-between border-t border-line pt-4 text-lg font-semibold">
          <span>Total</span>
          <span className="text-gold">{formatPrice(total, currency)}</span>
        </div>
        {formError && (
          <p role="alert" className="border border-[#5a3a32] px-4 py-3 text-sm text-[#e8a598]">
            {formError}
            {state.status === "error" && state.needsSignIn && (
              <>
                {" "}
                <Link href="/login?next=%2Fcheckout" className="font-semibold text-gold underline hover:text-gold-light">
                  Sign in again
                </Link>
              </>
            )}
          </p>
        )}
        <button
          type="submit"
          disabled={!paid || pending}
          className="flex h-[54px] cursor-pointer items-center justify-center gap-2.5 bg-gold font-semibold tracking-[0.04em] text-background hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <>
              <Spinner size={18} />
              Placing your order…
            </>
          ) : (
            "Confirm order"
          )}
        </button>
        {!paid && <span className="text-center text-[13px] text-[#9a927c]">Tick “I have made the transfer” to confirm your order.</span>}
        <Link href="/cart" className="text-center text-sm text-gold hover:text-gold-light">
          ← Back to cart
        </Link>
      </aside>
    </form>
  );
}

function Section({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 text-xl font-semibold">
        <span className="text-gold">{number}.</span> {title}
      </legend>
      {children}
    </fieldset>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-4">{children}</div>;
}

function TextField({
  name,
  label,
  error,
  ...rest
}: { name: string; label: string; error?: string } & Omit<ComponentProps<"input">, "name">) {
  const errorId = `${name}-error`;
  return (
    <label className="flex min-w-0 flex-1 basis-56 flex-col gap-1.5 text-[13px] text-muted">
      {label}
      <input name={name} required aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className={inputClass} {...rest} />
      {error && (
        <span id={errorId} className="text-[#e8a598]">
          {error}
        </span>
      )}
    </label>
  );
}

function Detail({ label, value, large, gold }: { label: string; value: string; large?: boolean; gold?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-[#9a927c]">{label}</span>
      <span className={`${large ? "text-xl tracking-[0.04em]" : ""} font-semibold ${gold ? "text-gold" : "text-foreground"}`}>{value}</span>
    </div>
  );
}
