import { gallery as defaultGallery, type GalleryItem } from "@/data/gallery";
import { categories } from "@/data/services";

/**
 * Site content the team edits from /admin/site instead of in the code.
 * Only what was changed is stored; everything else falls back to the
 * defaults below, which are the photos the site shipped with.
 */

export type PageImageSlot = "hero" | "aboutMain" | "aboutSecondary" | "pageHeader" | "bookingCta";

export const PAGE_IMAGE_SLOTS: Array<{
  id: PageImageSlot;
  label: string;
  hint: string;
  default: string;
  /** Longest side kept after upload: big backgrounds need more pixels. */
  maxWidth: number;
}> = [
  {
    id: "hero",
    label: "Grande photo d'accueil",
    hint: "Plein écran en haut de la page d'accueil. Photo horizontale, lumineuse.",
    default: "/images/hero.jpg",
    maxWidth: 2400,
  },
  {
    id: "aboutMain",
    label: "Photo « À propos »",
    hint: "Grande photo verticale de la section de présentation (accueil).",
    default: "/images/salon/reception.jpg",
    maxWidth: 1600,
  },
  {
    id: "aboutSecondary",
    label: "Petite photo « À propos »",
    hint: "Petite vignette posée sur la grande photo de présentation.",
    default: "/images/work/hair-balayage.jpg",
    maxWidth: 900,
  },
  {
    id: "pageHeader",
    label: "Bandeau des pages",
    hint: "Fond en haut des pages Prestations, Galerie, Contact, Réservation…",
    default: "/images/salon/nail-bar.jpg",
    maxWidth: 2400,
  },
  {
    id: "bookingCta",
    label: "Fond « Prendre rendez-vous »",
    hint: "Fond de l'encadré d'appel à réserver, en bas des pages.",
    default: "/images/salon/pedicure-lounge.jpg",
    maxWidth: 2400,
  },
];

export const CATEGORY_IMAGE_SLOTS = categories.map((category) => ({
  id: category.id,
  label: category.title,
  default: category.image,
}));

export type SiteImages = Record<PageImageSlot, string> & {
  /** Cover photo per service category, keyed by category id. */
  categories: Record<string, string>;
};

export type SiteGalleryItem = GalleryItem & { id: string };

export type SiteContent = {
  images: SiteImages;
  gallery: SiteGalleryItem[];
};

/** Stored overrides: slot id (or `category:<id>`) to image URL. */
export type ImageOverrides = Record<string, string>;

export function isImageSlot(slot: string) {
  if (PAGE_IMAGE_SLOTS.some((item) => item.id === slot)) return true;
  const category = slot.startsWith("category:") ? slot.slice("category:".length) : null;
  return Boolean(category && CATEGORY_IMAGE_SLOTS.some((item) => item.id === category));
}

export function maxWidthFor(slot: string) {
  return PAGE_IMAGE_SLOTS.find((item) => item.id === slot)?.maxWidth ?? 1600;
}

export const DEFAULT_GALLERY: SiteGalleryItem[] = defaultGallery.map((item, index) => ({
  ...item,
  id: `default-${index}`,
}));

export function resolveSiteContent(
  overrides: ImageOverrides = {},
  gallery: SiteGalleryItem[] | null = null,
): SiteContent {
  const pick = (key: string, fallback: string) => overrides[key]?.trim() || fallback;
  const images = Object.fromEntries(
    PAGE_IMAGE_SLOTS.map((slot) => [slot.id, pick(slot.id, slot.default)]),
  ) as Record<PageImageSlot, string>;
  return {
    images: {
      ...images,
      categories: Object.fromEntries(
        CATEGORY_IMAGE_SLOTS.map((slot) => [slot.id, pick(`category:${slot.id}`, slot.default)]),
      ),
    },
    gallery: gallery ?? DEFAULT_GALLERY,
  };
}

export const DEFAULT_SITE_CONTENT = resolveSiteContent();
