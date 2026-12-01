"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { LOCALES, LOCALE_COOKIE, LOCALE_META, type Locale } from "./config";
import { useLocale } from "./I18nProvider";
import { localizePath, splitLocale } from "./paths";

function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/**
 * One compact button ("FR ▾") that opens the list of languages. The entries
 * stay real links to each translation (`/fr/...`, `/de/...`), so search engines
 * still find them, and the cookie remembers the choice for the next visit.
 * Admin URLs carry no language, so there the cookie alone switches it.
 */
export function LanguageSwitcher({
  light = false,
  compact = false,
  placement = "down",
  align = "right",
}: {
  light?: boolean;
  /** Smaller trigger, for tight rows (mobile header, admin). */
  compact?: boolean;
  /** "up" opens the menu above the button (footer). */
  placement?: "down" | "up";
  /** Which edge of the button the menu lines up with. */
  align?: "left" | "right";
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const admin = pathname.startsWith("/admin");
  const { path } = splitLocale(pathname);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Close on outside click and on Escape (focus goes back to the button).
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (next: Locale, event: MouseEvent<HTMLAnchorElement>) => {
    rememberLocale(next);
    setOpen(false);
    if (admin) {
      event.preventDefault();
      if (next !== locale) window.location.reload();
    }
  };

  const trigger = light
    ? "border-cream/40 text-cream hover:border-cream hover:bg-cream/10"
    : "border-line text-ink hover:border-terracotta/50 hover:bg-blush/25";

  return (
    <div
      ref={rootRef}
      className="relative"
      // Leaving the menu with Tab closes it.
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Language: ${LOCALE_META[locale].label}`}
        className={`inline-flex items-center gap-1.5 rounded-full border tracking-wide transition-colors ${
          compact ? "h-9 px-2.5 text-[10px]" : "h-10 px-3.5 text-[11px]"
        } ${trigger}`}
      >
        <GlobeIcon className="h-3.5 w-3.5 opacity-80" />
        <span>{LOCALE_META[locale].short}</span>
        <svg
          viewBox="0 0 12 12"
          className={`h-2.5 w-2.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
          aria-hidden="true"
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>

      <ul
        id={menuId}
        hidden={!open}
        className={`absolute ${align === "left" ? "left-0" : "right-0"} z-[70] min-w-44 overflow-hidden rounded-2xl border border-line bg-cream py-1.5 text-ink shadow-soft ${
          placement === "up" ? "bottom-full mb-2" : "top-full mt-2"
        }`}
      >
        {LOCALES.map((code) => {
          const selected = code === locale;
          return (
            <li key={code}>
              <a
                href={admin ? pathname : localizePath(code, path)}
                hrefLang={LOCALE_META[code].html}
                lang={LOCALE_META[code].html}
                aria-current={selected ? "true" : undefined}
                onClick={(event) => pick(code, event)}
                className={`flex items-center justify-between gap-4 px-4 py-2.5 text-sm transition-colors ${
                  selected ? "text-terracotta" : "hover:bg-blush/35"
                }`}
              >
                <span>{LOCALE_META[code].label}</span>
                {selected ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                    <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <span className="text-[10px] tracking-wide text-ink-soft">{LOCALE_META[code].short}</span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function GlobeIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M1.75 8h12.5M8 1.75c1.7 1.75 2.5 3.83 2.5 6.25S9.7 12.5 8 14.25M8 1.75C6.3 3.5 5.5 5.58 5.5 8s.8 4.5 2.5 6.25"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}
