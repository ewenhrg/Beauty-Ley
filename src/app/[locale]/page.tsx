import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { ServicesPreview } from "@/components/ServicesPreview";
import { GalleryPreview } from "@/components/GalleryPreview";
import { SocialSection } from "@/components/SocialSection";
import { ContactSection } from "@/components/ContactSection";
import { BookingCta } from "@/components/BookingCta";
import type { Metadata } from "next";
import { LocalSeo } from "@/components/LocalSeo";
import { GoogleReviews } from "@/components/GoogleReviews";
import { getLocale } from "@/i18n/server";
import { seoCopy } from "@/i18n/seo";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getLocale(), "home");
}

export default async function HomePage() {
  const locale = await getLocale();

  return (
    <>
      <Hero kicker={seoCopy(locale).heroKicker} />
      <About />
      <ServicesPreview />
      <GoogleReviews />
      <GalleryPreview />
      <SocialSection />
      <LocalSeo />
      <ContactSection />
      <BookingCta />
    </>
  );
}
