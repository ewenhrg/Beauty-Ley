"use client";

import { useMemo, useState } from "react";
import type { GalleryItem } from "@/data/gallery";
import { useSiteContent } from "./SiteContentProvider";
import { Lightbox } from "./Lightbox";
import { Photo } from "./Photo";
import { Reveal } from "./Reveal";

const filters = [
  { id: "all", label: "Tout" },
  { id: "salon", label: "Le salon" },
  { id: "work", label: "Réalisations" },
] as const;

export function GalleryGrid({ items: given, limit }: { items?: GalleryItem[]; limit?: number }) {
  // The gallery edited from /admin/site unless a list is passed in.
  const { gallery } = useSiteContent();
  const items = given ?? gallery;
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [active, setActive] = useState<number | null>(null);

  const visible = useMemo(() => {
    const list = filter === "all" ? items : items.filter((item) => item.group === filter);
    return typeof limit === "number" ? list.slice(0, limit) : list;
  }, [filter, items, limit]);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer la galerie">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={`rounded-full px-4 py-2 text-[11px] tracking-[0.2em] uppercase transition-all duration-300 ${
              filter === item.id
                ? "bg-terracotta text-cream shadow-glow"
                : "text-ink-soft hover:bg-blush/25 hover:text-rose"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Same-size tiles (photos cropped to 4:5), two per row on phones; the lightbox shows them whole. */}
      <ul className="mt-6 grid grid-cols-2 gap-2 sm:mt-8 sm:gap-3 lg:grid-cols-3">
        {visible.map((item, index) => (
          <Reveal as="li" key={`${item.src}-${index}`} delay={(index % 6) * 70} >
            <button
              type="button"
              onClick={() => setActive(index)}
              className="hover-lift block w-full overflow-hidden rounded-xl focus-visible:outline-terracotta sm:rounded-[1.6rem]"
            >
              <Photo
                src={item.src}
                alt={item.alt}
                sizes="(min-width: 1024px) 400px, 50vw"
                className="aspect-[4/5] w-full object-cover"
              />
            </button>
          </Reveal>
        ))}
      </ul>

      {active !== null ? (
        <Lightbox
          items={visible}
          index={active}
          onClose={() => setActive(null)}
          onIndex={setActive}
        />
      ) : null}
    </div>
  );
}
