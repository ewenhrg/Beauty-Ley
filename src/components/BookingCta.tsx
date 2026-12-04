import Image from "next/image";
import { BookingButton } from "./BookingButton";
import { Reveal } from "./Reveal";
import { getT } from "@/i18n/server";
import { getSiteContent } from "@/server/repo/site-content";

export async function BookingCta() {
  const [t, { images }] = await Promise.all([getT(), getSiteContent()]);

  return (
    <section className="relative overflow-hidden">
      <Image src={images.bookingCta} alt="" fill sizes="100vw" quality={60} className="object-cover" />
      <div className="absolute inset-0 bg-linear-to-br from-terracotta/80 via-rose/70 to-gold-deep/70" />
      <div className="absolute inset-0 bg-linear-to-t from-ink/55 to-transparent" />
      <div
        aria-hidden="true"
        className="animate-drift pointer-events-none absolute -top-16 right-10 h-56 w-56 rounded-full bg-gold/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-drift-slow pointer-events-none absolute -bottom-20 left-10 h-64 w-64 rounded-full bg-cream/20 blur-3xl"
      />
      <div className="relative z-10 mx-auto max-w-4xl px-5 py-24 text-center sm:px-8 lg:py-28">
        <Reveal className="text-gradient-light text-[11px] font-semibold tracking-[0.28em] uppercase">
          {t("cta.eyebrow")}
        </Reveal>
        <Reveal as="h2" delay={80} className="font-display mt-5 text-4xl text-cream sm:text-5xl">
          {t("cta.title")}
        </Reveal>
        <Reveal as="p" delay={160} className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-cream/85">
          {t("cta.online")}
        </Reveal>
        <Reveal delay={240} className="mt-10">
          <BookingButton variant="light" />
        </Reveal>
      </div>
    </section>
  );
}
