import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { PriceList } from "@/components/PriceList";
import { BookingButton } from "@/components/BookingButton";
import { categories } from "@/data/services";
import { BookingCta } from "@/components/BookingCta";
import { Reveal } from "@/components/Reveal";
import { getLocale, getT } from "@/i18n/server";
import { breadcrumbJsonLd, JsonLd, pageMetadata } from "@/lib/seo";
import { seoCopy } from "@/i18n/seo";
import { Photo } from "@/components/Photo";
import { categoryKey } from "@/i18n/keys";
import { getSiteContent } from "@/server/repo/site-content";
import { getStoreStatus } from "@/server/db";
import { listCategories, listServices } from "@/server/repo/catalog";
import type { ServiceCategoryRow, ServiceRow } from "@/server/db/types";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getLocale(), "services");
}

type CatalogSection = { category: ServiceCategoryRow; services: ServiceRow[] };

/**
 * The services managed in /admin/prestations: active categories with their
 * active services, in the admin's order. French only (the admin catalogue has
 * no translations). Null when the catalogue cannot be read: the page then
 * falls back to the list shipped in the code.
 */
async function adminCatalog(): Promise<CatalogSection[] | null> {
  if (!getStoreStatus().ready) return null;
  try {
    const [cats, services] = await Promise.all([
      listCategories({ activeOnly: true }),
      listServices({ activeOnly: true }),
    ]);
    const sections = cats
      .map((category) => ({
        category,
        services: services.filter((service) => service.category_id === category.id),
      }))
      .filter((section) => section.services.length > 0);
    return sections.length ? sections : null;
  } catch (error) {
    console.error("[prestations]", error);
    return null;
  }
}

const sectionClass = (index: number) => (index % 2 === 0 ? "bg-blush/20" : "bg-transparent");
const gridClass =
  "mx-auto grid max-w-7xl items-start gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:py-20";

export default async function PrestationsPage() {
  const [t, locale, { images }, catalog] = await Promise.all([
    getT(),
    getLocale(),
    getSiteContent(),
    adminCatalog(),
  ]);
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(locale, "services")} />
      <PageHeader eyebrow={seoCopy(locale).heroKicker} title={t("page.services.title")}>
        <p>{t("page.services.lead")}</p>
      </PageHeader>

      {catalog
        ? catalog.map(({ category, services }, index) => (
            <section key={category.id} id={category.slug} className={sectionClass(index)}>
              <div className={gridClass}>
                <Reveal as="div" className="lg:sticky lg:top-28">
                  {category.image ? (
                    <Photo
                      src={category.image}
                      alt={category.name}
                      sizes="(min-width: 1024px) 40vw, 100vw"
                      className="hover-lift aspect-4/5 w-full rounded-[2rem] object-cover"
                    />
                  ) : null}
                  <h2 className="font-display mt-6 text-3xl">
                    <span className="text-gradient">{category.name}</span>
                  </h2>
                  {category.description ? (
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">{category.description}</p>
                  ) : null}
                  <div className="mt-6">
                    <BookingButton />
                  </div>
                </Reveal>
                <ul lang="fr">
                  {services.map((service) => (
                    <li key={service.id} className="border-b border-line py-3.5 transition-colors hover:bg-blush/15">
                      <span className="block text-sm tracking-wide text-ink">{service.name}</span>
                      {service.description ? (
                        <span className="mt-1 block text-xs leading-relaxed text-ink-soft">{service.description}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))
        : categories.map((category, index) => {
            const key = categoryKey(category.id);
            return (
              <section key={category.id} id={category.id} className={sectionClass(index)}>
                <div className={gridClass}>
                  <Reveal as="div" className="lg:sticky lg:top-28">
                    <Photo
                      src={images.categories[category.id] ?? category.image}
                      alt={category.imageAlt}
                      sizes="(min-width: 1024px) 40vw, 100vw"
                      className="hover-lift aspect-4/5 w-full rounded-[2rem] object-cover"
                    />
                    <h2 className="font-display mt-6 text-3xl">
                      <span className="text-gradient">{key ? t(key) : category.title}</span>
                    </h2>
                    <div className="mt-6">
                      <BookingButton />
                    </div>
                  </Reveal>
                  <PriceList groups={category.groups} />
                </div>
              </section>
            );
          })}
      <BookingCta />
    </>
  );
}
