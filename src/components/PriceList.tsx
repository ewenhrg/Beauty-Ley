"use client";

import type { ServiceGroup } from "@/data/services";
import { groupCatalogKey, itemCatalogKey, noteCatalogKey } from "@/data/services";
import { Reveal } from "./Reveal";
import { useCatalogLabel } from "@/i18n/I18nProvider";

/** Notes about prices or surcharges: shown while booking, not here. */
const PRICE_NOTES = new Set(["from-price", "lash-extras", "after-2-months-full", "men-plus-20"]);

/**
 * Services of each group, by name only. Prices are shown during booking, not
 * on the public pages.
 */
export function PriceList({ groups }: { groups: ServiceGroup[] }) {
  const label = useCatalogLabel();

  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-14">
      {groups.map((group, index) => (
        <Reveal
          as="section"
          key={group.id}
          delay={(index % 4) * 90}
          aria-labelledby={group.id}
          className={`min-w-0${group.id === "coloration-avancee" ? " lg:col-span-2" : ""}`}
        >
          <h3
            id={group.id}
            className="bg-terracotta px-4 py-3 text-[12px] font-medium tracking-[0.22em] text-cream uppercase"
          >
            {label(groupCatalogKey(group.id), group.title)}
          </h3>
          <ul>
            {group.items.map((item) => (
              <li
                key={item.id}
                className="border-b border-line py-3.5 text-sm tracking-wide text-ink transition-colors hover:bg-blush/15"
              >
                {label(itemCatalogKey(group.id, item.id), item.name)}
              </li>
            ))}
          </ul>
          {group.notes?.filter((note) => !PRICE_NOTES.has(note)).map((note) => (
            <p key={note} className="mt-3 text-[11px] tracking-[0.12em] text-ink-soft uppercase">
              {label(noteCatalogKey(note), note)}
            </p>
          ))}
        </Reveal>
      ))}
    </div>
  );
}
