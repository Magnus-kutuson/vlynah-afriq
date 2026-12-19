import Link from "next/link";
import { cacheLife } from "next/cache";

export function SiteFooter() {
  return (
    <footer className="border-t border-gold">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-6 px-6 py-10">
        <span className="text-xl font-bold tracking-[0.06em]">
          VLYNAH <span className="text-xs font-medium tracking-[0.3em] text-gold">AFRIQ WEARS</span>
        </span>
        <nav aria-label="Footer" className="flex flex-wrap gap-6 text-sm">
          <a href="#instagram" className="text-gold hover:text-gold-light">Instagram</a>
          <a href="#whatsapp" className="text-gold hover:text-gold-light">WhatsApp</a>
          <a href="#contact" className="text-gold hover:text-gold-light">Contact</a>
          <a href="#shipping" className="text-gold hover:text-gold-light">Shipping &amp; returns</a>
          <Link href="/admin/login" className="text-[#9a927c] hover:text-gold-light">Admin</Link>
        </nav>
        <span className="text-[13px] text-[#8c846e]">
          © <CurrentYear /> Vlynah Afriq Wears
        </span>
      </div>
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
