import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ProductGrid } from "@/components/product-grid";
import { SiteFooter } from "@/components/site-footer";
import { AnnouncementBar, SiteHeader } from "@/components/site-header";
import { formatPrice } from "@/lib/money";
import { CATEGORIES, getHomeProducts, getShopSettings } from "@/lib/shop";
import { LoadingNote } from "@/components/spinner";

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<div className="h-[38px] bg-gold" />}>
        <AnnouncementBar />
      </Suspense>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <PatternStrip />
        <section id="shop" className="mx-auto flex max-w-[1240px] scroll-mt-6 flex-col gap-8 px-6 py-[72px]">
          <Suspense fallback={<LoadingNote>Loading the collection…</LoadingNote>}>
            <HomeProducts />
          </Suspense>
        </section>
        <Values />
        <Newsletter />
      </main>
      <SiteFooter />
    </>
  );
}

function Hero() {
  return (
    <section className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-12 px-6 py-[72px]">
      <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-6">
        <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">NEW SEASON COLLECTION</span>
        <h1 className="text-5xl font-bold leading-[1.05] sm:text-[64px]">
          Wear your heritage <em className="font-medium text-gold">in gold.</em>
        </h1>
        <p className="max-w-[480px] text-lg leading-relaxed text-muted">
          Bold African prints and tailored pieces, made for the moments you want to be remembered.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="#shop" className="bg-gold px-8 py-4 text-[15px] font-semibold tracking-[0.04em] text-background hover:bg-gold-light hover:text-background">
            Shop the collection
          </Link>
          <Link href="#about" className="border border-gold px-8 py-[15px] text-[15px] font-semibold tracking-[0.04em] text-gold hover:text-gold-light">
            Our story
          </Link>
        </div>
      </div>
      <div className="relative min-w-0 flex-[1_1_420px]">
        {/* Placeholder photo (Unsplash, Delight Dzansi): replace with the shop's own before launch */}
        <div className="relative aspect-[4/5] w-full overflow-hidden border border-[#3a3320] bg-[#1a1710]">
          <Image
            src="/images/hero.jpg"
            alt="Woman wearing a wide-sleeved Ankara print top"
            fill
            preload
            sizes="(max-width: 900px) 100vw, 600px"
            className="object-cover object-top"
          />
        </div>
        <div className="absolute bottom-8 left-0 flex flex-col gap-1 border border-gold bg-background px-5 py-4 sm:-left-5">
          <span className="text-xs tracking-[0.2em] text-gold">HANDMADE</span>
          <span className="text-xl font-medium">Tailored to order</span>
        </div>
      </div>
    </section>
  );
}

function PatternStrip() {
  return (
    <div
      aria-hidden="true"
      className="h-7 border-y border-gold opacity-55"
      style={{
        backgroundImage:
          "repeating-linear-gradient(45deg, var(--color-gold) 0 2px, transparent 2px 14px), repeating-linear-gradient(-45deg, var(--color-gold) 0 2px, transparent 2px 14px)",
      }}
    />
  );
}

async function HomeProducts() {
  const [products, settings] = await Promise.all([getHomeProducts(), getShopSettings()]);
  const gridProducts = products.map((p) => ({ ...p, priceLabel: formatPrice(p.price, settings.currency) }));
  return <ProductGrid products={gridProducts} categories={CATEGORIES} />;
}

const VALUES = [
  {
    title: "Authentic prints",
    body: "Fabrics chosen for colour, weight and story.",
    icon: <path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.3l6-.7z" />,
  },
  {
    title: "Made to measure",
    body: "Send your sizes and we tailor the fit to you.",
    icon: (
      <>
        <path d="M4 20L20 4" />
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="6" cy="18" r="2.5" />
        <path d="M8 8l12 12" />
      </>
    ),
  },
  {
    title: "Delivered to you",
    body: "Carefully packed and shipped to your door.",
    icon: (
      <>
        <path d="M3 7h11v9H3z" />
        <path d="M14 10h4l3 3v3h-7" />
        <circle cx="7" cy="18" r="2" />
        <circle cx="17" cy="18" r="2" />
      </>
    ),
  },
];

function Values() {
  return (
    <section id="about" className="relative scroll-mt-6 overflow-hidden border-y border-line bg-panel">
      {/* Placeholder photo (Unsplash, Eva Blue), darkened so the text stays readable.
          Only 15% of it shows through the overlay, so a small, low-quality copy stretched to
          fit looks the same: about 80 KB instead of 270 KB. The sizes value makes every
          screen, including sharp phone screens, pick the 640px-wide copy. */}
      <Image
        src="/images/fabric.jpg"
        alt=""
        fill
        sizes="(min-resolution: 2dppx) 320px, 640px"
        quality={40}
        className="object-cover"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[#0b0b0b]/85" />
      <div className="relative mx-auto grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-8 px-6 py-[72px]">
        {VALUES.map((v) => (
          <div key={v.title} className="flex flex-col gap-2.5">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="text-gold">
              {v.icon}
            </svg>
            <h3 className="text-[22px] font-medium">{v.title}</h3>
            <p className="text-[15px] leading-relaxed text-muted">{v.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Newsletter() {
  return (
    <section className="mx-auto flex max-w-[760px] flex-col items-center gap-5 px-6 py-20 text-center">
      <h2 className="text-4xl font-bold">
        Join the <span className="text-gold">Vlynah</span> circle
      </h2>
      <p className="text-base leading-relaxed text-muted">Be first to hear about new drops and private offers.</p>
      {/* Sign-ups are not saved yet; this form will be connected in a later step. */}
      <form className="flex w-full max-w-[520px] flex-wrap justify-center gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          placeholder="Your email address"
          className="h-[52px] min-w-0 flex-[1_1_260px] border border-[#3a3320] bg-panel px-[18px] text-[15px] text-foreground placeholder:text-[#8c846e] focus:border-gold focus:outline-none"
        />
        <button type="submit" className="h-[52px] cursor-pointer bg-gold px-7 text-[15px] font-semibold text-background hover:bg-gold-light">
          Subscribe
        </button>
      </form>
    </section>
  );
}
