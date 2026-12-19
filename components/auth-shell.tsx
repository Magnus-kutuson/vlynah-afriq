import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

// Split-screen frame used by the sign-in pages: a brand panel on the left,
// the form on the right. On phones the panel sits above the form.

type Props = {
  eyebrow: string;
  title: ReactNode;
  text: string;
  /** Optional photo behind the brand panel. */
  image?: { src: string; alt: string };
  children: ReactNode;
};

export function AuthShell({ eyebrow, title, text, image, children }: Props) {
  return (
    <div className="flex min-h-screen flex-wrap bg-background text-foreground">
      <section className="relative flex min-h-[300px] flex-[1_1_480px] flex-col justify-between gap-10 overflow-hidden border-line bg-panel p-8 sm:p-12 min-[960px]:border-r">
        {image ? (
          <>
            <Image src={image.src} alt={image.alt} fill preload sizes="(max-width: 960px) 100vw, 50vw" className="object-cover object-top" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-[#0b0b0b]/70 to-[#0b0b0b]/30" />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, #d4af37 0 1px, transparent 1px 22px), repeating-linear-gradient(-45deg, #d4af37 0 1px, transparent 1px 22px)",
            }}
          />
        )}
        <Link href="/" className="relative flex w-fit flex-col leading-tight text-foreground hover:text-foreground">
          <span className="text-[26px] font-bold tracking-[0.04em]">VLYNAH</span>
          <span className="text-xs tracking-[0.32em] text-gold">AFRIQ WEARS</span>
        </Link>
        <div className="relative flex max-w-[420px] flex-col gap-3.5">
          <span className="text-[13px] font-semibold tracking-[0.3em] text-gold">{eyebrow}</span>
          <span className="text-4xl font-bold leading-[1.1] sm:text-5xl">{title}</span>
          <span className="text-base leading-relaxed text-muted">{text}</span>
        </div>
      </section>

      <main className="flex min-w-0 flex-[1_1_480px] items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-[420px] flex-col gap-7">
          {children}
          <Link href="/" className="text-sm text-[#9a927c] hover:text-gold">
            ← Back to the shop
          </Link>
        </div>
      </main>
    </div>
  );
}
