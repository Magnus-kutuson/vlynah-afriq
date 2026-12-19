"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Orders", match: (p: string) => p === "/admin" || p.startsWith("/admin/orders") },
  { href: "/admin/products", label: "Products", match: (p: string) => p.startsWith("/admin/products") },
  { href: "/admin/settings", label: "Shop settings", match: (p: string) => p.startsWith("/admin/settings") },
];

/** The admin sections, with the current one highlighted. */
export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-row flex-wrap gap-1 lg:flex-col">
      {LINKS.map((l) => {
        const current = l.match(pathname);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current ? "page" : undefined}
            className="flex h-11 items-center border-gold px-4 text-[15px] text-muted hover:text-gold aria-[current=page]:bg-[#1a1710] aria-[current=page]:font-semibold aria-[current=page]:text-gold lg:border-l-2 lg:border-transparent lg:aria-[current=page]:border-gold"
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
