import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { getSiteContent } from "@/server/repo/site-content";

/**
 * Top of every inner page. Uses the CSS `.reveal` animation (not the JS
 * <Reveal>) so the title is visible before hydration: it is often the LCP.
 */
export async function PageHeader({
  eyebrow,
  title,
  children,
  compact = false,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  /** Short band (booking page): on phones the content starts right away. */
  compact?: boolean;
}) {
  const { images } = await getSiteContent();
  return (
    <header
      className={`relative overflow-hidden ${
        compact
          ? "pt-[calc(5.75rem+env(safe-area-inset-top)+var(--promo-banner-h,0px))] pb-6 sm:pt-[calc(8rem+var(--promo-banner-h,0px))] sm:pb-12"
          : "pt-[calc(7.25rem+env(safe-area-inset-top)+var(--promo-banner-h,0px))] pb-14 sm:pt-[calc(9rem+var(--promo-banner-h,0px))] sm:pb-24"
      }`}
    >
      <Image
        src={images.pageHeader}
        alt=""
        fill
        priority
        sizes="100vw"
        quality={60}
        className="object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-r from-terracotta/85 via-rose/55 to-gold-deep/45" />
      <div
        aria-hidden="true"
        className="animate-drift pointer-events-none absolute -top-10 right-16 h-48 w-48 rounded-full bg-gold/25 blur-3xl"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <h1>
          <span className="reveal text-gradient-light block text-[11px] font-semibold tracking-[0.28em] uppercase">
            {eyebrow}
          </span>
          <span
            className="reveal-lcp font-display mt-4 block text-4xl text-cream sm:text-6xl"
            style={{ "--delay": "80ms" } as CSSProperties}
          >
            {title}
          </span>
        </h1>
        {children ? (
          <div className={`reveal mt-5 max-w-xl text-cream/85 ${compact ? "hidden sm:block" : ""}`} style={{ "--delay": "160ms" } as CSSProperties}>
            {children}
          </div>
        ) : null}
      </div>
    </header>
  );
}
