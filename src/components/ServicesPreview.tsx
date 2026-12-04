"use client";

import { LocalizedLink } from "./LocalizedLink";
import { categories } from "@/data/services";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";
import { useT } from "@/i18n/I18nProvider";
import { Photo } from "./Photo";
import { categoryKey } from "@/i18n/keys";
import { useSiteContent } from "./SiteContentProvider";

export function ServicesPreview() {
  const t = useT();
  const { images } = useSiteContent();
  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Reveal className="text-gradient text-[11px] font-semibold tracking-[0.28em] uppercase">
              {t("services.eyebrow")}
            </Reveal>
            <Reveal as="h2" delay={80} className="font-display mt-4 text-4xl text-ink sm:text-5xl">
              {t("services.title")}
            </Reveal>
          </div>
        </div>

        {/* Compact tiles: 2 per row on phones, 3 on tablets, all 6 in one row on desktop. */}
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {categories.map((category, index) => {
            const key = categoryKey(category.id);
            return (
              <Reveal as="li" key={category.id} delay={index * 90}>
                <LocalizedLink
                  href={category.href}
                  className="hover-lift group relative block overflow-hidden rounded-[1.25rem] ring-1 ring-transparent transition-[box-shadow,transform] hover:ring-gold/60"
                >
                  <Photo
                    src={images.categories[category.id] ?? category.image}
                    alt={category.imageAlt}
                    sizes="(min-width: 1024px) 200px, (min-width: 640px) 33vw, 50vw"
                    className="aspect-[3/4] w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/45 to-transparent transition-opacity duration-500 group-hover:from-ink/95" />
                  <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                    <h3 className="font-display text-lg leading-tight text-cream drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] sm:text-xl">
                      {key ? t(key) : category.title}
                    </h3>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[9px] tracking-[0.16em] text-cream/90 uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
                      {t("services.discover")}
                      <span className="transition-transform duration-500 group-hover:translate-x-1">
                        →
                      </span>
                    </p>
                  </div>
                </LocalizedLink>
              </Reveal>
            );
          })}
        </ul>

        <div className="mt-16 flex justify-center">
          <BookingButton />
        </div>
      </div>
    </section>
  );
}
