import type { Metadata } from "next";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/site-header";
import { requireAdmin } from "@/lib/auth";

// Placeholder until the admin dashboard is built: shows who is signed in
// and lets them sign out.

export const metadata: Metadata = {
  title: "Admin · Vlynah Afriq Wears",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-6 py-4">
          <Logo />
          <form action={logout}>
            <button
              type="submit"
              className="h-11 cursor-pointer border border-[#3a3320] px-4 text-sm text-foreground hover:border-gold hover:text-gold"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col gap-3 px-6 py-12">
        <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">SHOP ADMIN</span>
        <Suspense fallback={<h1 className="text-4xl font-bold">Welcome</h1>}>
          <Welcome />
        </Suspense>
        <p className="text-muted">The dashboard for orders, payments and products is coming next.</p>
      </main>
    </div>
  );
}

async function Welcome() {
  const admin = await requireAdmin();
  return <h1 className="text-4xl font-bold">Welcome, {admin.name || admin.email}</h1>;
}
