import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";

// Shared frame for the admin sign-in, forgot-password and reset-password pages.
// The "(auth)" folder groups them without adding to the URL.

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminAuthLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AuthShell
      eyebrow="SHOP ADMIN"
      title={
        <>
          Run your shop <em className="font-medium text-gold">in gold.</em>
        </>
      }
      text="Check transfers, send orders and add new pieces, all in one place."
    >
      {children}
    </AuthShell>
  );
}
