import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin-nav";
import { BrandMark } from "@/components/brand";

// The signed-in admin area: a sidebar on wide screens, a bar across the top on
// phones. Each page checks the admin is signed in (requireAdmin), and so does
// every admin action.

export const metadata: Metadata = {
  title: { template: "%s · Admin · Vlynah Afriq", default: "Admin · Vlynah Afriq" },
  robots: { index: false, follow: false },
};

export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-6 border-b border-line bg-panel px-5 py-5 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:border-r lg:border-b-0 lg:py-8">
        <Link href="/admin" className="flex items-center gap-2.5 text-foreground hover:text-foreground">
          <BrandMark size={38} />
          <span className="flex flex-col leading-none">
            <span className="gold-text font-display text-[19px] font-semibold tracking-[0.08em]">VLYNAH</span>
            <span className="mt-1 text-[10px] font-semibold tracking-[0.35em] text-muted">ADMIN</span>
          </span>
        </Link>
        <AdminNav />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm lg:mt-auto lg:flex-col lg:items-start">
          <Link href="/" className="text-gold hover:text-gold-light">
            ← View shop
          </Link>
          <form action={logout}>
            <button type="submit" className="h-11 cursor-pointer text-[#9a927c] hover:text-gold-light">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-8 px-5 py-8 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
