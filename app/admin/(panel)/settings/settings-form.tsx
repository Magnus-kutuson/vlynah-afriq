"use client";

import { useActionState, useState } from "react";
import { updateSettings, type AdminResult } from "@/app/actions/admin";
import { formatPrice } from "@/lib/money";
import { AdminField, AdminInput, amountToInput, ResultMessage, SaveButton } from "@/components/admin-ui";

type Values = {
  bankAccountName: string;
  bankName: string;
  bankAccountNumber: string;
  whatsappNumber: string;
  freeDeliveryOver: number | null;
};

// Suggestions only: the owner can type any bank or mobile money service.
const BANKS = [
  "GCB Bank",
  "Ecobank Ghana",
  "Absa Bank Ghana",
  "Stanbic Bank Ghana",
  "Standard Chartered Bank Ghana",
  "Fidelity Bank Ghana",
  "CalBank",
  "Zenith Bank Ghana",
  "Access Bank Ghana",
  "Republic Bank Ghana",
  "Prudential Bank",
  "Consolidated Bank Ghana (CBG)",
  "Agricultural Development Bank (ADB)",
  "UBA Ghana",
  "First Atlantic Bank",
  "OmniBSIC Bank",
  "National Investment Bank",
  "MTN Mobile Money",
  "Telecel Cash",
  "AT Money",
];

export function SettingsForm({ initial }: { initial: Values }) {
  const [result, formAction, pending] = useActionState<AdminResult | null, FormData>(updateSettings, null);
  // Controlled fields, so what was typed stays put if saving fails.
  const [v, setV] = useState({ ...initial, freeDeliveryOver: amountToInput(initial.freeDeliveryOver) });
  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [key]: e.target.value }));

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <input type="hidden" name="currency" value="GHS" />

      <section aria-labelledby="bank-heading" className="flex flex-col gap-5 border border-line bg-panel p-6">
        <div className="flex flex-col gap-1">
          <h2 id="bank-heading" className="text-xl font-semibold">
            Where shoppers pay
          </h2>
          <p className="text-sm text-muted">Shown on the checkout and order pages. Double-check the account number: shoppers copy it exactly.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <AdminField label="Account name" hint="The name on the account, as the bank shows it.">
            <AdminInput name="bankAccountName" value={v.bankAccountName} onChange={set("bankAccountName")} maxLength={120} autoComplete="off" />
          </AdminField>
          <AdminField label="Bank or mobile money" hint="Pick from the list or type your own.">
            <AdminInput name="bankName" value={v.bankName} onChange={set("bankName")} list="banks" maxLength={120} autoComplete="off" />
            <datalist id="banks">
              {BANKS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </AdminField>
        </div>
        <div className="flex flex-wrap gap-4">
          <AdminField label="Account number" hint="Digits only. For mobile money, the wallet's phone number.">
            <AdminInput
              name="bankAccountNumber"
              value={v.bankAccountNumber}
              onChange={set("bankAccountNumber")}
              inputMode="numeric"
              maxLength={40}
              autoComplete="off"
            />
          </AdminField>
          <AdminField label="WhatsApp number" hint="Shoppers can send receipts and questions here.">
            <AdminInput name="whatsappNumber" type="tel" value={v.whatsappNumber} onChange={set("whatsappNumber")} placeholder="+233 20 000 0000" maxLength={30} />
          </AdminField>
        </div>

        {(v.bankAccountName || v.bankName || v.bankAccountNumber) && (
          <div className="flex flex-col gap-3 border border-gold/60 bg-[#14110a] p-5" aria-label="Preview">
            <span className="text-xs font-semibold tracking-[0.2em] text-gold">WHAT SHOPPERS WILL SEE</span>
            <div className="flex flex-wrap gap-x-10 gap-y-3">
              <Preview label="Account name" value={v.bankAccountName} />
              <Preview label="Bank" value={v.bankName} />
              <Preview label="Account number" value={v.bankAccountNumber} />
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="free-heading" className="flex flex-col gap-5 border border-line bg-panel p-6">
        <div className="flex flex-col gap-1">
          <h2 id="free-heading" className="text-xl font-semibold">
            Free delivery
          </h2>
          <p className="text-sm text-muted">Orders worth at least this much get free delivery. Leave it empty to always charge delivery.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <AdminField label="Free delivery from (GH₵)" hint={freeHint(v.freeDeliveryOver)}>
            <AdminInput name="freeDeliveryOver" value={v.freeDeliveryOver} onChange={set("freeDeliveryOver")} inputMode="decimal" placeholder="e.g. 1000" maxLength={12} />
          </AdminField>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <SaveButton pending={pending}>Save settings</SaveButton>
        <ResultMessage result={result} />
      </div>
    </form>
  );
}

function freeHint(input: string) {
  const n = Number(input.replace(/[,\s]/g, ""));
  if (!input.trim()) return "Free delivery is off.";
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return `Orders of ${formatPrice(Math.round(n * 100))} or more get free delivery.`;
}

function Preview({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-[#9a927c]">{label}</span>
      <span className={`font-semibold ${value ? "text-foreground" : "text-[#e8a598]"}`}>{value || "Missing"}</span>
    </div>
  );
}
