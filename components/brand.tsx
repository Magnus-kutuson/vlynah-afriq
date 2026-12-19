import Link from "next/link";

// The House of Vlynah Afriq logo, redrawn as a vector from the brand artwork:
// a "V" and an "A" woven together, the V's left stroke a threaded needle and
// its right stroke ending in a curl of thread.

/** The shared gold gradient. Rendered once in the root layout; every mark uses it. */
export function BrandDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
      <defs>
        <linearGradient id="vlynah-gold" gradientUnits="userSpaceOnUse" x1="200" y1="50" x2="460" y2="630">
          <stop offset="0" stopColor="#fbeeb8" />
          <stop offset="0.35" stopColor="#e6c35c" />
          <stop offset="0.7" stopColor="#c99a2e" />
          <stop offset="1" stopColor="#8f661c" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// "url(#…) #d4af37": plain gold if the gradient isn't on the page.
const GOLD = "url(#vlynah-gold) #d4af37";

/** The needle-and-thread "VA" mark on its own. `size` is the width and height in pixels. */
export function BrandMark({ size = 40, className = "", title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="40 40 590 590"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={`shrink-0 ${className}`}
    >
      <g fill="none" stroke={GOLD} strokeLinecap="round" strokeLinejoin="round">
        {/* The A, with its crossbar */}
        <path d="M215 615 L345 85 L480 615" strokeWidth="10" />
        <path d="M259 435 H434" strokeWidth="10" />
        {/* The V's right stroke, ending in a curl of thread */}
        <path d="M350 605 L528 118" strokeWidth="11" />
        <path d="M528 118 C498 95 500 58 523 58 C547 58 549 96 528 104 C560 112 592 96 614 76" strokeWidth="6" />
        {/* Thread looping out of the needle's eye */}
        <path d="M172 104 C118 66 46 96 60 152 C74 212 178 272 250 340" strokeWidth="4.5" />
      </g>
      {/* The needle: the V's left stroke, wide at the eye and sharp at the point */}
      <path d="M154.6 95.7 A11 11 0 0 1 175.4 88.3 L352.4 604.1 L347.6 605.9 Z" fill={GOLD} />
      {/* The needle's eye */}
      <path d="M174 118 L189 160" stroke="#0b0b0b" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/** "VLYNAH / AFRIQ" in the brand's engraved capitals, gold. */
export function BrandWordmark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const big = { sm: "text-[19px]", md: "text-[23px]", lg: "text-[40px]" }[size];
  const small = { sm: "text-[9px]", md: "text-[10px]", lg: "text-[15px]" }[size];
  return (
    <span className="flex flex-col items-center font-display leading-none">
      <span className={`${big} gold-text font-semibold tracking-[0.08em]`}>VLYNAH</span>
      <span className={`${small} gold-text mt-1 font-semibold tracking-[0.55em] [margin-right:-0.55em]`}>AFRIQ</span>
    </span>
  );
}

/** The site logo: mark and wordmark side by side, linking home. */
export function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <Link href="/" aria-label="Vlynah Afriq, home" className="flex w-fit items-center gap-2.5 text-foreground hover:text-foreground">
      <BrandMark size={size === "sm" ? 36 : 46} />
      <BrandWordmark size={size} />
    </Link>
  );
}
