import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/brand";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/settings", label: "Shop settings" },
] as const;

/** Header for the signed-in admin pages. `current` is the page's own path. */
export function AdminHeader({ current }: { current: (typeof LINKS)[number]["href"] }) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Logo />
        <nav aria-label="Admin" className="flex flex-wrap items-center gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.href === current ? "page" : undefined}
              className="flex h-11 items-center px-4 text-sm text-muted hover:text-gold aria-[current=page]:text-gold aria-[current=page]:underline aria-[current=page]:underline-offset-8"
            >
              {l.label}
            </Link>
          ))}
          <form action={logout}>
            <button
              type="submit"
              className="ml-2 h-11 cursor-pointer border border-[#3a3320] px-4 text-sm text-foreground hover:border-gold hover:text-gold"
            >
              Sign out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
