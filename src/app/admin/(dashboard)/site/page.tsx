import { Card } from "@/components/admin/ui";
import { GalleryManager, ImageSlotCard, ReviewsEditor, type ImageSlotView } from "@/components/admin/SiteContentEditor";
import { requirePage } from "@/server/access";
import { getGallery, getImageOverrides, getReviews, getSalonOverrides } from "@/server/repo/site-content";
import { SalonInfoForm } from "@/components/admin/SalonInfoForm";
import {
  CATEGORY_IMAGE_SLOTS,
  DEFAULT_REVIEWS,
  PAGE_IMAGE_SLOTS,
  resolveSalon,
  type ReviewsContent,
  type SalonOverrides,
} from "@/lib/site-content";

export const dynamic = "force-dynamic";

export default async function AdminSitePage() {
  await requirePage("site");

  let overrides: Record<string, string> = {};
  let gallery: Awaited<ReturnType<typeof getGallery>> = [];
  let salonOverrides: SalonOverrides = {};
  let reviews: ReviewsContent = DEFAULT_REVIEWS;
  let problem: string | null = null;
  try {
    [overrides, gallery, salonOverrides, reviews] = await Promise.all([
      getImageOverrides(),
      getGallery(),
      getSalonOverrides(),
      getReviews(),
    ]);
  } catch (error) {
    problem = error instanceof Error ? error.message : "Contenu du site indisponible.";
  }

  // Cards are keyed on their photo below: a saved upload starts the card fresh.
  const pageSlots: ImageSlotView[] = PAGE_IMAGE_SLOTS.map((slot) => ({
    slot: slot.id,
    label: slot.label,
    hint: slot.hint,
    current: overrides[slot.id] ?? slot.default,
    custom: Boolean(overrides[slot.id]),
  }));
  const categorySlots: ImageSlotView[] = CATEGORY_IMAGE_SLOTS.map((slot) => {
    const key = `category:${slot.id}`;
    return {
      slot: key,
      label: slot.label,
      hint: "Vignette de la page d'accueil. La photo de la page Prestations se change dans Prestations → catégorie.",
      current: overrides[key] ?? slot.default,
      custom: Boolean(overrides[key]),
    };
  });

  return (
    <div>
      <header>
        <p className="text-gradient text-[11px] font-semibold tracking-[0.28em] uppercase">Site</p>
        <h1 className="font-display mt-2 text-3xl text-ink sm:text-4xl">Contenu du site</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Changez les informations du salon, les photos du site et la galerie, sans toucher au code. Chaque changement
          est en ligne en quelques secondes. Photos JPG, PNG ou WebP, 8 Mo maximum : elles sont
          redimensionnées et compressées automatiquement.
        </p>
      </header>

      {problem ? (
        <p role="alert" className="mt-6 rounded-xl bg-rose/12 px-4 py-3 text-sm text-rose">
          {problem}
        </p>
      ) : (
        <div className="mt-8 space-y-8">
          <Card title="Informations du salon">
            <p className="-mt-2 mb-5 text-sm text-ink-soft">
              Téléphone, WhatsApp, adresse, horaires, réseaux sociaux : utilisés dans le pied de
              page, la page Contact, les boutons WhatsApp et les informations envoyées à Google.
            </p>
            <SalonInfoForm
              salon={resolveSalon(salonOverrides)}
              custom={Object.keys(salonOverrides).length > 0}
            />
          </Card>

          <Card title="Photos des pages">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {pageSlots.map((view) => (
                <ImageSlotCard key={`${view.slot}:${view.current}`} view={view} />
              ))}
            </div>
          </Card>

          <Card title="Photos des catégories">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {categorySlots.map((view) => (
                <ImageSlotCard key={`${view.slot}:${view.current}`} view={view} />
              ))}
            </div>
          </Card>

          <Card title={`Galerie (${gallery.length} photos)`}>
            <p className="-mt-2 mb-5 text-sm text-ink-soft">
              Les 9 premières photos apparaissent aussi sur la page d&apos;accueil. Utilisez les
              flèches pour changer l&apos;ordre.
            </p>
            <GalleryManager items={gallery} />
          </Card>

          <Card title="Avis Google">
            <p className="-mt-2 mb-5 text-sm text-ink-soft">
              La note et les avis affichés sur la page d&apos;accueil.
            </p>
            <ReviewsEditor content={reviews} />
          </Card>
        </div>
      )}
    </div>
  );
}
