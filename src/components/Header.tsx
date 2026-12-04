"use client";

import { LocalizedLink } from "./LocalizedLink";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { BookingButton } from "./BookingButton";
import { nav } from "@/data/salon";
import { useSiteContent } from "./SiteContentProvider";
import { InstagramIcon } from "./SocialIcons";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";
import { useT } from "@/i18n/I18nProvider";
import { splitLocale } from "@/i18n/paths";

export function Header({ hasPromo = false }: { hasPromo?: boolean }) {
  // Compare against unprefixed paths so `/fr/tarifs` highlights "Tarifs".
  const pathname = splitLocale(usePathname()).path.replace(/(.)\/$/, "$1");
  const t = useT();
  const { salon } = useSiteContent();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const home = pathname === "/";

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  // Smart sticky: hide while scrolling down, show again as soon as the visitor
  // scrolls up (or is near the top). Small moves are ignored to avoid flicker.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      setScrolled(y > 24);
      const delta = y - lastY;
      if (y < 96) setHidden(false);
      else if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
      if (Math.abs(delta) > 6 || y < 96) lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const light = home && !scrolled && !open;
  // Never hide while the menu is open.
  const tucked = hidden && !open;

  return (
    <header
      // Keyboard users tabbing into the header bring it back.
      onFocusCapture={() => setHidden(false)}
      className={`fixed inset-x-0 z-50 isolate transition-[background-color,color,box-shadow,transform] duration-300 ease-out motion-reduce:transition-none ${
        hasPromo ? "top-[var(--promo-banner-h)]" : "top-0 pt-[env(safe-area-inset-top)]"
      } ${
        light ? "bg-transparent text-cream" : "bg-cream/92 text-ink shadow-soft backdrop-blur-md"
      } ${tucked ? "-translate-y-[calc(100%+var(--promo-banner-h))]" : "translate-y-0"}`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 lg:px-8">
        <LocalizedLink
          href="/"
          className="relative z-10 transition-transform duration-300 hover:scale-[1.03]"
        >
          <Logo inverted={light} compact />
        </LocalizedLink>

        <nav className="hidden items-center gap-5 xl:gap-8 lg:flex" aria-label={t("header.navAria")}>
          {nav.map((item) => {
            const external = "external" in item && item.external;
            const className = `nav-link text-[11px] tracking-[0.22em] uppercase transition-colors ${
              !external && pathname === item.href
                ? "text-terracotta"
                : light
                  ? "text-cream/80 hover:text-cream"
                  : "text-ink-soft hover:text-rose"
            }`;
            return external ? (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={className}
              >
                {t(item.key)}
              </a>
            ) : (
              <LocalizedLink key={item.href} href={item.href} data-active={pathname === item.href} className={className}>
                {t(item.key)}
              </LocalizedLink>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher light={light} />
          <a
            href={salon.social.instagram.href}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram Beauty Ley"
            className={light ? "text-cream/80 hover:text-cream" : "text-ink-soft hover:text-ink"}
          >
            <InstagramIcon className="h-4 w-4" />
          </a>
          <BookingButton variant={light ? "light" : "solid"} />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher light={light && !open} compact />
          <button
            type="button"
            className="relative z-10 flex h-11 w-11 items-center justify-center"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t("header.closeMenu") : t("header.openMenu")}
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">{t("header.menu")}</span>
            <span className="flex w-6 flex-col gap-1.5">
              <span className={`block h-px w-full origin-center transition ${light && !open ? "bg-cream" : "bg-ink"} ${open ? "translate-y-2 rotate-45" : ""}`} />
              <span className={`block h-px w-full transition ${light && !open ? "bg-cream" : "bg-ink"} ${open ? "opacity-0" : ""}`} />
              <span className={`block h-px w-full origin-center transition ${light && !open ? "bg-cream" : "bg-ink"} ${open ? "-translate-y-2 -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!open}
        className="max-h-[min(100svh,100dvh)] overflow-y-auto border-t border-line bg-cream pb-[max(6rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <nav className="flex flex-col px-6 py-8" aria-label={t("header.mobileNavAria")}>
          {nav.map((item) => {
            const className =
              "flex min-h-12 items-center border-b border-line py-4 text-sm tracking-[0.2em] text-ink uppercase";
            return "external" in item && item.external ? (
              <a key={item.href} href={item.href} target="_blank" rel="noreferrer" className={className}>
                {t(item.key)}
              </a>
            ) : (
              <LocalizedLink key={item.href} href={item.href} className={className}>
                {t(item.key)}
              </LocalizedLink>
            );
          })}
          <div className="pt-8">
            <BookingButton className="w-full" />
          </div>
        </nav>
      </div>
    </header>
  );
}
