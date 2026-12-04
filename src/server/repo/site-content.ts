import { cache } from "react";
import { getStore, getStoreStatus } from "../db";
import { newId } from "../ids";
import {
  DEFAULT_GALLERY,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_CONTENT,
  isImageSlot,
  resolveSiteContent,
  type ImageOverrides,
  type ReviewsContent,
  type SalonOverrides,
  type SiteContent,
  type SiteGalleryItem,
} from "@/lib/site-content";

const IMAGES_KEY = "images";
const GALLERY_KEY = "gallery";
const SALON_KEY = "salon";
const REVIEWS_KEY = "reviews";
const MIGRATION_HINT =
  "La table du contenu du site n'existe pas encore. Exécutez supabase/migrations/20261204_site_content.sql dans Supabase.";

async function readValue<T>(key: string): Promise<T | null> {
  try {
    const rows = await getStore().select("site_content", { eq: { id: key }, limit: 1 });
    return (rows[0]?.value as T | undefined) ?? null;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/site_content|does not exist|42P01|PGRST/i.test(message)) throw new Error(MIGRATION_HINT);
    throw error;
  }
}

async function writeValue(key: string, value: unknown) {
  const store = getStore();
  const updated_at = new Date().toISOString();
  const existing = await readValue(key);
  if (existing === null) {
    await store.insert("site_content", [{ id: key, value, updated_at }]);
  } else {
    await store.update("site_content", key, { value, updated_at });
  }
}

/**
 * Everything the public pages show from the admin, with the shipped photos as
 * fallback. Never throws: a missing table or store just means "defaults".
 * Cached per request, so every component of one page shares one read.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  if (!getStoreStatus().ready) return DEFAULT_SITE_CONTENT;
  try {
    const [overrides, gallery, salon, reviews] = await Promise.all([
      readValue<ImageOverrides>(IMAGES_KEY),
      readValue<SiteGalleryItem[]>(GALLERY_KEY),
      readValue<SalonOverrides>(SALON_KEY),
      readValue<ReviewsContent>(REVIEWS_KEY),
    ]);
    return resolveSiteContent(
      overrides ?? {},
      Array.isArray(gallery) ? gallery : null,
      salon ?? {},
      reviews && Array.isArray(reviews.reviews) ? reviews : null,
    );
  } catch (error) {
    console.error("[site-content]", error);
    return DEFAULT_SITE_CONTENT;
  }
});

/** What the admin page needs: the stored overrides, so it can offer "reset". */
export async function getImageOverrides(): Promise<ImageOverrides> {
  return (await readValue<ImageOverrides>(IMAGES_KEY)) ?? {};
}

/** Sets (or, with null, resets to the original) the photo of one slot. */
export async function setImageOverride(slot: string, url: string | null) {
  if (!isImageSlot(slot)) throw new Error("Emplacement de photo inconnu.");
  const current = { ...(await getImageOverrides()) };
  if (url) current[slot] = url;
  else delete current[slot];
  await writeValue(IMAGES_KEY, current);
}

export async function getGallery(): Promise<SiteGalleryItem[]> {
  const stored = await readValue<SiteGalleryItem[]>(GALLERY_KEY);
  return Array.isArray(stored) ? stored : DEFAULT_GALLERY;
}

async function saveGallery(items: SiteGalleryItem[]) {
  await writeValue(GALLERY_KEY, items);
}

export async function addGalleryItem(input: Omit<SiteGalleryItem, "id">, position: "start" | "end" = "start") {
  const items = await getGallery();
  const item: SiteGalleryItem = { ...input, id: newId("gal") };
  await saveGallery(position === "start" ? [item, ...items] : [...items, item]);
  return item;
}

export async function updateGalleryItem(id: string, patch: Partial<Omit<SiteGalleryItem, "id" | "src">>) {
  const items = await getGallery();
  if (!items.some((item) => item.id === id)) return false;
  await saveGallery(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  return true;
}

export async function removeGalleryItem(id: string) {
  const items = await getGallery();
  const next = items.filter((item) => item.id !== id);
  if (next.length === items.length) return false;
  await saveGallery(next);
  return true;
}

/** Moves one photo up (-1) or down (+1) in the gallery order. */
export async function moveGalleryItem(id: string, direction: -1 | 1) {
  const items = [...(await getGallery())];
  const index = items.findIndex((item) => item.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= items.length) return false;
  [items[index], items[target]] = [items[target], items[index]];
  await saveGallery(items);
  return true;
}

/** Back to the gallery the site shipped with. */
export async function resetGallery() {
  await saveGallery(DEFAULT_GALLERY);
}

/** Salon details as the team last saved them (empty: everything as shipped). */
export async function getSalonOverrides(): Promise<SalonOverrides> {
  return (await readValue<SalonOverrides>(SALON_KEY)) ?? {};
}

/** Replaces the saved salon details; an empty object brings back the originals. */
export async function saveSalonOverrides(overrides: SalonOverrides) {
  await writeValue(SALON_KEY, overrides);
}

export async function getReviews(): Promise<ReviewsContent> {
  const stored = await readValue<ReviewsContent>(REVIEWS_KEY);
  return stored && Array.isArray(stored.reviews) ? stored : DEFAULT_REVIEWS;
}

export async function saveReviewsSummary(rating: number, count: number | null) {
  const current = await getReviews();
  await writeValue(REVIEWS_KEY, { ...current, rating, count });
}

export async function addReview(review: Omit<ReviewsContent["reviews"][number], "id">) {
  const current = await getReviews();
  await writeValue(REVIEWS_KEY, {
    ...current,
    reviews: [{ ...review, id: newId("rev") }, ...current.reviews],
  });
}

export async function removeReview(id: string) {
  const current = await getReviews();
  const reviews = current.reviews.filter((review) => review.id !== id);
  if (reviews.length === current.reviews.length) return false;
  await writeValue(REVIEWS_KEY, { ...current, reviews });
  return true;
}
