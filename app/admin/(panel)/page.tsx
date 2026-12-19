import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin-header";
import { getAdminSettings } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

// The admin home. Orders and products pages are still to come.

export const metadata: Metadata = {
  title: "Admin · Vlynah Afriq Wears",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AdminHeader current="/admin" />
      <main className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col gap-8 px-6 py-12">
        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">SHOP ADMIN</span>
          <Suspense fallback={<h1 className="text-4xl font-bold">Welcome</h1>}>
            <Welcome />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <CheckoutStatus />
        </Suspense>
        <p className="text-muted">Pages for orders, payments and products are coming next.</p>
      </main>
    </div>
  );
}

async function Welcome() {
  const admin = await requireAdmin();
  return <h1 className="text-4xl font-bold">Welcome, {admin.name || admin.email}</h1>;
}

async function CheckoutStatus() {
  const { settings, delivery } = await getAdminSettings();
  const bankComplete = Boolean(settings?.bankAccountName && settings?.bankName && settings?.bankAccountNumber);
  const hasDelivery = delivery.some((d) => d.isActive);
  const open = bankComplete && hasDelivery;
  const missing = [!bankComplete && "your bank details", !hasDelivery && "a delivery option"].filter(Boolean).join(" and ");

  return (
    <Link
      href="/admin/settings"
      className={`flex max-w-xl flex-col gap-1 border p-6 hover:border-gold ${open ? "border-line bg-panel" : "border-[#5a3a32]"}`}
    >
      <span className={`text-lg font-semibold ${open ? "text-gold" : "text-[#e8a598]"}`}>{open ? "Checkout is open" : "Checkout is paused"}</span>
      <span className="text-muted">
        {open
          ? "Shoppers can order and pay into your account. Change your bank details or delivery options →"
          : `Add ${missing} so shoppers can order →`}
      </span>
    </Link>
  );
}
