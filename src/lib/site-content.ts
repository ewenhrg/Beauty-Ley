import { gallery as defaultGallery, type GalleryItem } from "@/data/gallery";
import { categories } from "@/data/services";
import { salon as shippedSalon } from "@/data/salon";
import { googleRating, googleReviews, type GoogleReview } from "@/data/reviews";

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

export type OpeningSlot = { day: number; opens: string; closes: string };
export type SocialLink = { label: string; handle: string; href: string };

/** Same shape as `data/salon`, with the fields the team can change widened to strings. */
export type SalonData = {
  name: string;
  tagline: string;
  city: string;
  country: string;
  currency: string;
  phone: string;
  phoneDisplay: string;
  address: { street: string; locality: string; region: string; postalCode: string; countryCode: string };
  openingHours: OpeningSlot[];
  location: { lat: number; lng: number; mapsUrl: string; placeUrl: string; embedUrl: string };
  social: { instagram: SocialLink; snapchat: SocialLink; facebook: SocialLink; whatsapp: SocialLink };
};

/** What the admin form edits. Every field is optional: unset means "as shipped". */
export type SalonOverrides = Partial<{
  phone: string;
  phoneDisplay: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  street: string;
  locality: string;
  region: string;
  postalCode: string;
  mapsUrl: string;
  placeUrl: string;
  instagramUrl: string;
  instagramHandle: string;
  facebookUrl: string;
  facebookHandle: string;
  snapchatUrl: string;
  snapchatHandle: string;
  /** Seven entries (0 = Sunday); a closed day has no entry. */
  hours: OpeningSlot[];
}>;

export const DEFAULT_SALON: SalonData = JSON.parse(JSON.stringify(shippedSalon));

/** Digits only, for wa.me links: "+20 128 134 3424" -> "201281343424". */
export function whatsappDigits(value: string) {
  return value.replace(/\D/g, "");
}

export function resolveSalon(overrides: SalonOverrides = {}): SalonData {
  const base = DEFAULT_SALON;
  const pick = (value: string | undefined, fallback: string) => value?.trim() || fallback;
  const whatsappNumber = overrides.whatsappNumber?.trim();
  return {
    ...base,
    phone: pick(overrides.phone, base.phone),
    phoneDisplay: pick(overrides.phoneDisplay, base.phoneDisplay),
    address: {
      ...base.address,
      street: pick(overrides.street, base.address.street),
      locality: pick(overrides.locality, base.address.locality),
      region: pick(overrides.region, base.address.region),
      postalCode: pick(overrides.postalCode, base.address.postalCode),
    },
    openingHours: Array.isArray(overrides.hours) ? overrides.hours : base.openingHours,
    location: {
      ...base.location,
      mapsUrl: pick(overrides.mapsUrl, base.location.mapsUrl),
      placeUrl: pick(overrides.placeUrl, base.location.placeUrl),
    },
    social: {
      instagram: {
        ...base.social.instagram,
        href: pick(overrides.instagramUrl, base.social.instagram.href),
        handle: pick(overrides.instagramHandle, base.social.instagram.handle),
      },
      facebook: {
        ...base.social.facebook,
        href: pick(overrides.facebookUrl, base.social.facebook.href),
        handle: pick(overrides.facebookHandle, base.social.facebook.handle),
      },
      snapchat: {
        ...base.social.snapchat,
        href: pick(overrides.snapchatUrl, base.social.snapchat.href),
        handle: pick(overrides.snapchatHandle, base.social.snapchat.handle),
      },
      whatsapp: {
        ...base.social.whatsapp,
        href: whatsappNumber ? `https://wa.me/${whatsappDigits(whatsappNumber)}` : base.social.whatsapp.href,
        handle: pick(overrides.whatsappDisplay, whatsappNumber || base.social.whatsapp.handle),
      },
    },
  };
}

/** Official WhatsApp chat, with an optional prefilled message. */
export function whatsappLink(salon: SalonData, text?: string) {
  const base = salon.social.whatsapp.href;
  if (!text?.trim()) return base;
  return `${base}?text=${encodeURIComponent(text.trim())}`;
}

export type SiteReview = GoogleReview & { id: string };

/** Google rating badge and the reviews copied from the Google profile. */
export type ReviewsContent = {
  rating: number;
  /** Total number of Google reviews; null hides the "based on N reviews" line. */
  count: number | null;
  reviews: SiteReview[];
};

export const DEFAULT_REVIEWS: ReviewsContent = {
  rating: googleRating.rating,
  count: googleRating.count,
  reviews: googleReviews.map((review, index) => ({ ...review, id: `default-${index}` })),
};

export type SiteContent = {
  images: SiteImages;
  gallery: SiteGalleryItem[];
  salon: SalonData;
  reviews: ReviewsContent;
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
  salon: SalonOverrides = {},
  reviews: ReviewsContent | null = null,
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
    salon: resolveSalon(salon),
    reviews: reviews ?? DEFAULT_REVIEWS,
  };
}

export const DEFAULT_SITE_CONTENT = resolveSiteContent();
