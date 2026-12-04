"use client";

import { LocalizedLink } from "./LocalizedLink";
import { Reveal } from "./Reveal";
import { Photo } from "./Photo";
import { useT } from "@/i18n/I18nProvider";
import { useSiteContent } from "./SiteContentProvider";

export function GalleryPreview() {
  const t = useT();
  const { gallery } = useSiteContent();
  const preview = gallery.slice(0, 9);

  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Reveal className="text-gradient text-[11px] font-semibold tracking-[0.28em] uppercase">
              {t("gallery.eyebrow")}
            </Reveal>
            <Reveal as="h2" delay={80} className="font-display mt-4 text-4xl text-ink sm:text-5xl">
              {t("gallery.title")}
            </Reveal>
          </div>
          <LocalizedLink
            href="/galerie"
            className="nav-link text-[11px] tracking-[0.22em] text-rose uppercase underline-offset-4 hover:text-ink"
          >
            {t("gallery.see")}
          </LocalizedLink>
        </div>

        {/* Two small columns on phones (and six photos) to keep the page short. */}
        <ul className="mt-8 columns-2 gap-2.5 sm:mt-12 sm:gap-4 lg:columns-3">
          {preview.map((item, index) => (
            <Reveal as="li" key={item.id} delay={index * 70} className={`mb-2.5 break-inside-avoid sm:mb-4 ${index >= 6 ? "hidden sm:block" : ""}`}>
              <Photo
                src={item.src}
                alt={item.alt}
                sizes="(min-width: 1024px) 400px, 50vw"
                className="h-auto w-full rounded-xl sm:rounded-[1.5rem]"
              />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
