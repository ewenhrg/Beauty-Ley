"use client";

import { Reveal } from "./Reveal";
import { Photo } from "./Photo";
import { useT } from "@/i18n/I18nProvider";
import { useSiteContent } from "./SiteContentProvider";

export function About() {
  const t = useT();
  const { images } = useSiteContent();
  return (
    <section className="relative">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-28">
        <div className="relative pb-10 sm:pb-12">
          <Photo
              src={images.aboutMain}
              alt={t("about.altReception")}
              className="aspect-4/5 w-full rounded-[2rem] object-cover"
             sizes="(min-width: 1024px) 40vw, 100vw" />
          <div className="absolute right-4 -bottom-8 hidden w-36 overflow-hidden rounded-[1.5rem] shadow-soft sm:block lg:right-6 lg:w-44">
            <Photo
                src={images.aboutSecondary}
                alt={t("about.altHair")}
                className="aspect-3/4 w-full object-cover"
               sizes="(min-width: 1024px) 176px, 144px" />
          </div>
        </div>
        <div className="relative z-10 pt-10 lg:pt-0 lg:pl-4">
          <Reveal className="text-gradient text-[11px] font-semibold tracking-[0.28em] uppercase">
            {t("about.eyebrow")}
          </Reveal>
          <Reveal as="h2" delay={80} className="font-display mt-4 text-4xl text-ink sm:text-5xl">
            Beauty Ley
          </Reveal>
          <Reveal delay={140} className="gold-rule mt-6" />
          <Reveal as="p" delay={180} className="mt-8 max-w-md text-base leading-8 text-ink-soft">
            {t("about.body")}
          </Reveal>
          <dl className="mt-10 grid max-w-md grid-cols-2 gap-x-6 gap-y-8">
            <Reveal as="div" delay={240}>
              <dt className="text-[11px] tracking-[0.2em] text-rose uppercase">{t("about.place")}</dt>
              <dd className="mt-2 font-display text-2xl">Hurghada</dd>
            </Reveal>
            <Reveal as="div" delay={300}>
              <dt className="text-[11px] tracking-[0.2em] text-rose uppercase">{t("about.studio")}</dt>
              <dd className="mt-2 font-display text-2xl">{t("about.studioValue")}</dd>
            </Reveal>
          </dl>
        </div>
      </div>
    </section>
  );
}
