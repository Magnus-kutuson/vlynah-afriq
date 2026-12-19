import { BrandMark, BrandWordmark } from "@/components/brand";

// The shop's loading spinner: a gold arc turning on a faint ring.
// Works in server and client components. Screen readers hear the label
// (when given) instead of seeing an unlabelled animation.

type Props = {
  /** Size in pixels. */
  size?: number;
  /** Read out by screen readers; leave empty when the text next to it already says it. */
  label?: string;
  className?: string;
};

export function Spinner({ size = 20, label, className = "" }: Props) {
  return (
    <span role={label ? "status" : undefined} className={`inline-flex shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="animate-spin motion-reduce:animate-[spin_2.5s_linear_infinite]"
      >
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}

/** A spinner with text beside it, for sections that are loading. */
export function LoadingNote({ children }: { children: string }) {
  return (
    <p role="status" className="flex items-center gap-3 py-6 text-muted">
      <Spinner size={22} className="text-gold" />
      {children}
    </p>
  );
}

/** The brand mark inside a spinning gold ring. */
function BrandSpinner({ size }: { size: number }) {
  return (
    <span className="relative flex items-center justify-center text-gold" style={{ width: size, height: size }}>
      <Spinner size={size} className="absolute inset-0" />
      <BrandMark size={Math.round(size * 0.58)} />
    </span>
  );
}

/** Full-area loading screen: the needle mark with a spinning gold ring around it. */
export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-5 px-6 py-24">
      <BrandSpinner size={88} />
      <span className="text-[13px] tracking-[0.3em] text-muted">{label.toUpperCase()}…</span>
    </div>
  );
}

/**
 * Covers the page for a moment when it's opened or refreshed, then fades away by
 * itself (pure CSS, see .splash in globals.css), so it also goes away if scripts
 * fail to load. Moving between pages inside the site keeps the layout, so it
 * doesn't show again then. Hidden from screen readers, which can read the page
 * straight away. Laid out like the brand artwork.
 */
export function SplashScreen() {
  return (
    <div
      aria-hidden="true"
      className="splash fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-background bg-[radial-gradient(circle_at_50%_38%,#2a2211_0%,#0b0b0b_60%)] px-6"
    >
      <BrandSpinner size={132} />
      <span className="flex flex-col items-center gap-2">
        <span className="font-display text-[11px] font-semibold tracking-[0.4em] text-gold">THE HOUSE OF</span>
        <BrandWordmark size="lg" />
      </span>
      {/* Padding so the gold reaches the script's swashes, which overhang the letters' box */}
      <span className="gold-text font-script px-3 py-1 text-[34px] leading-tight">Tailored to your taste</span>
    </div>
  );
}
