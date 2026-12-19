import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin-header";
import { getAdminSettings } from "@/lib/admin-data";
import { DeliveryOptions } from "./delivery-options";
import { SettingsForm } from "./settings-form";
import { LoadingNote } from "@/components/spinner";

export const metadata: Metadata = {
  title: "Shop settings · Admin · Vlynah Afriq Wears",
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AdminHeader current="/admin/settings" />
      <main className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-10 px-6 py-12">
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">SHOP ADMIN</span>
          <h1 className="text-4xl font-bold">Shop settings</h1>
          <p className="text-muted">What shoppers see at checkout: where to send their payment and how their order reaches them.</p>
        </div>
        <Suspense fallback={<LoadingNote>Loading settings…</LoadingNote>}>
          <Settings />
        </Suspense>
      </main>
    </div>
  );
}

// getAdminSettings() checks the admin is signed in (and sends them to sign in if not).
async function Settings() {
  const { settings, delivery } = await getAdminSettings();
  const bankComplete = Boolean(settings?.bankAccountName && settings?.bankName && settings?.bankAccountNumber);
  const activeDelivery = delivery.filter((d) => d.isActive).length;
  const open = bankComplete && activeDelivery > 0;

  return (
    <>
      <p
        role="status"
        className={`border px-5 py-4 leading-relaxed ${open ? "border-gold/60 bg-[#14110a] text-foreground" : "border-[#5a3a32] text-[#e8a598]"}`}
      >
        {open ? (
          <>
            <span className="font-semibold text-gold">Checkout is open.</span> Shoppers can place orders and pay into your account.
          </>
        ) : (
          <>
            <span className="font-semibold">Checkout is paused.</span>{" "}
            {!bankComplete && "Add your account name, bank and account number below. "}
            {activeDelivery === 0 && "Turn on at least one delivery option. "}
            Until then, shoppers can’t place orders.
          </>
        )}
      </p>

      <SettingsForm
        initial={{
          bankAccountName: settings?.bankAccountName ?? "",
          bankName: settings?.bankName ?? "",
          bankAccountNumber: settings?.bankAccountNumber ?? "",
          whatsappNumber: settings?.whatsappNumber ?? "",
          freeDeliveryOver: settings?.freeDeliveryOver ?? null,
        }}
      />

      <DeliveryOptions options={delivery.map(({ id, name, note, fee, isActive }) => ({ id, name, note, fee, isActive }))} />
    </>
  );
}
