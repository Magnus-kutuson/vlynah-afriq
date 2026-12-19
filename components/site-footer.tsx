import Link from "next/link";
import { Logo } from "@/components/brand";
import { cacheLife } from "next/cache";

export function SiteFooter() {
  return (
    <footer className="border-t border-gold">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-6 px-6 py-10">
        <Logo size="sm" />
        <nav aria-label="Footer" className="flex flex-wrap gap-6 text-sm">
          <a href="#contact" className="text-gold hover:text-gold-light">Contact</a>
          <a href="#shipping" className="text-gold hover:text-gold-light">Shipping &amp; returns</a>
          <Link href="/admin/login" className="text-[#9a927c] hover:text-gold-light">Admin</Link>
        </nav>
        <span className="text-[13px] text-[#8c846e]">
          © <CurrentYear /> Vlynah Afriq Wears
        </span>
      </div>
      <SocialLinks />
      {/* Remove this line once the placeholder photos are replaced with the shop's own */}
      <p className="mx-auto max-w-[1240px] px-6 pb-8 text-xs text-[#8c846e]">
        Placeholder photos from{" "}
        <a href="https://unsplash.com/@alkebulanprints" className="text-[#9a927c] underline hover:text-gold-light">Delight Dzansi</a>,{" "}
        <a href="https://unsplash.com/@divaris" className="text-[#9a927c] underline hover:text-gold-light">Divaris Shirichena</a> and{" "}
        <a href="https://unsplash.com/@evablue" className="text-[#9a927c] underline hover:text-gold-light">Eva Blue</a> on Unsplash.
      </p>
    </footer>
  );
}

// Reading the clock must be cached when Cache Components is on.
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

// The shop's social accounts, as on the brand poster.
const SOCIALS = [
  { name: "Instagram", handle: "Vlynah_Afriq", href: "https://www.instagram.com/Vlynah_Afriq/", icon: <InstagramIcon /> },
  { name: "Snapchat", handle: "Vlynah_m20", href: "https://www.snapchat.com/add/Vlynah_m20", icon: <SnapchatIcon /> },
  { name: "TikTok", handle: "Vlynah", href: "https://www.tiktok.com/@Vlynah", icon: <TikTokIcon /> },
];

/** Gold-outlined pills with each account's handle, like the poster. */
function SocialLinks() {
  return (
    <ul aria-label="Follow us" className="mx-auto flex max-w-[1240px] flex-wrap gap-3 px-6 pb-8">
      {SOCIALS.map((s) => (
        <li key={s.name}>
          <a
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.handle} on ${s.name} (opens in a new tab)`}
            className="flex h-10 items-center gap-2 rounded-full border border-gold/70 px-4 text-sm text-foreground hover:border-gold hover:text-gold-light"
          >
            <span className="text-gold">{s.icon}</span>
            {s.handle}
          </a>
        </li>
      ))}
    </ul>
  );
}

function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function SnapchatIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3c-3 0-5 2.2-5 5.2v2.3l-1.6-.4c-.5 0-.8.6-.3.9l1.8 1c-.6 1.6-1.8 2.8-3.4 3.4.3.8 1.5 1 2.6 1.2.2.6.3 1.2.9 1.2.7 0 1.4-.4 2.4-.1 1.1.4 1.6 1.3 2.6 1.3s1.5-.9 2.6-1.3c1-.3 1.7.1 2.4.1.6 0 .7-.6.9-1.2 1.1-.2 2.3-.4 2.6-1.2-1.6-.6-2.8-1.8-3.4-3.4l1.8-1c.5-.3.2-.9-.3-.9l-1.6.4V8.2C17 5.2 15 3 12 3z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3c.4 2.6 2.2 4.4 5 4.6" />
    </svg>
  );
}
