import { beforeEach, describe, expect, it } from "vitest";
import { getStore } from "@/server/db";
import { ensureSeeded } from "@/server/repo/bootstrap";
import {
  addGalleryItem,
  getGallery,
  getImageOverrides,
  getSiteContent,
  moveGalleryItem,
  removeGalleryItem,
  resetGallery,
  addReview,
  getReviews,
  removeReview,
  saveReviewsSummary,
  saveSalonOverrides,
  setImageOverride,
  updateGalleryItem,
} from "@/server/repo/site-content";
import { DEFAULT_GALLERY, DEFAULT_REVIEWS, DEFAULT_SALON, PAGE_IMAGE_SLOTS, resolveSalon, whatsappLink } from "@/lib/site-content";

beforeEach(async () => {
  await ensureSeeded();
  for (const row of await getStore().select("site_content")) {
    await getStore().remove("site_content", row.id);
  }
});

const hero = PAGE_IMAGE_SLOTS.find((slot) => slot.id === "hero")!;

describe("page photos", () => {
  it("shows the shipped photos until something is changed", async () => {
    const content = await getSiteContent();
    expect(content.images.hero).toBe(hero.default);
    expect(content.gallery).toHaveLength(DEFAULT_GALLERY.length);
  });

  it("replaces one slot and resets it back", async () => {
    await setImageOverride("hero", "/uploads/site/new-hero.webp");
    await setImageOverride("category:ongles", "/uploads/site/nails.webp");
    expect(await getImageOverrides()).toEqual({
      hero: "/uploads/site/new-hero.webp",
      "category:ongles": "/uploads/site/nails.webp",
    });

    await setImageOverride("hero", null);
    expect(await getImageOverrides()).toEqual({ "category:ongles": "/uploads/site/nails.webp" });
  });

  it("refuses an unknown slot", async () => {
    await expect(setImageOverride("not-a-slot", "/x.webp")).rejects.toThrow();
    await expect(setImageOverride("category:unknown", "/x.webp")).rejects.toThrow();
  });
});

describe("gallery", () => {
  it("adds a photo at the top, edits, moves and removes it", async () => {
    const added = await addGalleryItem({ src: "/uploads/gallery/a.webp", alt: "Nouvelle photo", group: "work" });
    let items = await getGallery();
    expect(items[0].id).toBe(added.id);
    expect(items).toHaveLength(DEFAULT_GALLERY.length + 1);

    expect(await updateGalleryItem(added.id, { alt: "Ongles dorés", group: "salon" })).toBe(true);
    expect((await getGallery())[0]).toMatchObject({ alt: "Ongles dorés", group: "salon", src: "/uploads/gallery/a.webp" });

    expect(await moveGalleryItem(added.id, 1)).toBe(true);
    items = await getGallery();
    expect(items[1].id).toBe(added.id);
    expect(await moveGalleryItem(items[0].id, -1)).toBe(false);

    expect(await removeGalleryItem(added.id)).toBe(true);
    expect((await getGallery()).some((item) => item.id === added.id)).toBe(false);
  });

  it("can go back to the shipped gallery", async () => {
    await removeGalleryItem(DEFAULT_GALLERY[0].id);
    expect(await getGallery()).toHaveLength(DEFAULT_GALLERY.length - 1);
    await resetGallery();
    expect(await getGallery()).toEqual(DEFAULT_GALLERY);
  });

  it("is what the public site reads", async () => {
    const added = await addGalleryItem({ src: "/uploads/gallery/b.webp", alt: "B", group: "work" });
    const content = await getSiteContent();
    expect(content.gallery[0].id).toBe(added.id);
  });
});

describe("salon details", () => {
  it("keeps the shipped details when nothing is saved", () => {
    expect(resolveSalon({})).toEqual(DEFAULT_SALON);
  });

  it("builds the WhatsApp link from the number the team types", () => {
    const salon = resolveSalon({ whatsappNumber: "+20 100 000 0000" });
    expect(salon.social.whatsapp.href).toBe("https://wa.me/201000000000");
    expect(salon.social.whatsapp.handle).toBe("+20 100 000 0000");
    expect(whatsappLink(salon, "Bonjour")).toBe("https://wa.me/201000000000?text=Bonjour");
  });

  it("applies new hours, with closed days left out", () => {
    const hours = [{ day: 1, opens: "10:00", closes: "19:00" }];
    expect(resolveSalon({ hours }).openingHours).toEqual(hours);
  });

  it("is what the public site reads after a save, and resets", async () => {
    await saveSalonOverrides({ phoneDisplay: "+20 100 000 0000", street: "Nouvelle adresse 12" });
    let salon = (await getSiteContent()).salon;
    expect(salon.phoneDisplay).toBe("+20 100 000 0000");
    expect(salon.address.street).toBe("Nouvelle adresse 12");
    expect(salon.address.locality).toBe(DEFAULT_SALON.address.locality);

    await saveSalonOverrides({});
    salon = (await getSiteContent()).salon;
    expect(salon).toEqual(DEFAULT_SALON);
  });
});

describe("google reviews", () => {
  it("starts from the shipped rating and saves a new one", async () => {
    expect(await getReviews()).toEqual(DEFAULT_REVIEWS);
    await saveReviewsSummary(4.9, 120);
    expect((await getSiteContent()).reviews).toMatchObject({ rating: 4.9, count: 120 });
  });

  it("adds a review on top and removes it", async () => {
    await addReview({ author: "Sara M.", rating: 5, text: "Super accueil" });
    const [first] = (await getReviews()).reviews;
    expect(first).toMatchObject({ author: "Sara M.", rating: 5 });
    expect(await removeReview(first.id)).toBe(true);
    expect((await getReviews()).reviews).toHaveLength(DEFAULT_REVIEWS.reviews.length);
  });
});
