"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookingApiError, fetchCatalog } from "@/lib/booking-client";
import type { CatalogDto, ServiceDto } from "@/lib/booking-types";
import { priceLabel } from "@/lib/booking-types";
import { useWhatsappBookingUrl } from "../SiteContentProvider";
import { useT } from "@/i18n/I18nProvider";
import { WhatsAppIcon } from "../SocialIcons";
import { BookingFlow } from "./BookingFlow";
import { Photo } from "../Photo";
import { Notice, Skeleton } from "./ui";

function normalise(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function HybridReservation() {
  const t = useT();
  const whatsappBookingUrl = useWhatsappBookingUrl();
  const [catalog, setCatalog] = useState<CatalogDto | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [onlineServiceId, setOnlineServiceId] = useState<string | null>(null);
  // `?service=<id>` (from a "Prendre rendez-vous" button on /prestations) pre-selects it.
  const preselect = useSearchParams().get("service");

  useEffect(() => {
    const controller = new AbortController();
    fetchCatalog(controller.signal)
      .then((data) => {
        setCatalog(data);
        const wanted = preselect ? data.services.find((service) => service.id === preselect) : undefined;
        setCategoryId((current) => current || wanted?.categoryId || data.categories[0]?.id || "");
        if (wanted) {
          setSelectedId(wanted.id);
          // Bring the chosen service into view once the list has rendered.
          window.setTimeout(() => {
            document.getElementById(`service-${wanted.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 150);
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setCatalogError(
          error instanceof BookingApiError ? error.message : t("booking.loadError"),
        );
      });
    return () => controller.abort();
  }, [t, preselect]);

  const services = useMemo(() => catalog?.services ?? [], [catalog]);
  const categories = useMemo(() => {
    if (!catalog) return [];
    const used = new Set(services.map((service) => service.categoryId));
    return catalog.categories.filter((category) => used.has(category.id));
  }, [catalog, services]);

  const searching = query.trim().length > 1;
  const visible = useMemo(() => {
    if (searching) {
      const needle = normalise(query.trim());
      return services.filter((service) => normalise(service.name).includes(needle));
    }
    return services.filter((service) => service.categoryId === categoryId);
  }, [services, categoryId, query, searching]);

  const selected = services.find((service) => service.id === selectedId) ?? null;
  const fromLabel = t("price.from");

  if (onlineServiceId) {
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            setOnlineServiceId(null);
            setSelectedId(onlineServiceId);
          }}
          className="mb-6 text-[11px] tracking-[0.18em] text-ink-soft uppercase transition-colors hover:text-terracotta"
        >
          ← {t("booking.changeService")}
        </button>
        <BookingFlow presetServiceId={onlineServiceId} hideServiceStep />
      </div>
    );
  }

  if (catalogError) {
    return <Notice tone="error">{catalogError}</Notice>;
  }

  if (!catalog) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    );
  }

  const whatsappHref =
    selected?.bookingChannel === "whatsapp"
      ? whatsappBookingUrl(t("booking.whatsapp.forService", { service: selected.name }))
      : null;

  return (
    <div>
      <div className="relative">
        <label className="sr-only" htmlFor="hybrid-service-search">
          {t("booking.service.search")}
        </label>
        <SearchIcon />
        <input
          id="hybrid-service-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("booking.service.searchPlaceholder")}
          className="w-full rounded-2xl border border-line bg-white/70 py-3.5 pr-4 pl-11 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-terracotta"
        />
      </div>

      {searching ? null : (
        // What the salon offers, as photo tiles: tap one to see its services below.
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories.map((category) => {
            const active = category.id === categoryId;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  setCategoryId(category.id);
                  window.setTimeout(() => {
                    document.getElementById("hybrid-service-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 60);
                }}
                aria-pressed={active}
                className={`group relative block overflow-hidden rounded-2xl text-left ring-offset-2 ring-offset-cream transition-shadow duration-300 ${
                  active ? "ring-2 ring-terracotta shadow-soft" : "ring-1 ring-line hover:ring-terracotta/50"
                }`}
              >
                {category.image ? (
                  <Photo
                    src={category.image}
                    alt=""
                    sizes="(min-width: 640px) 240px, 50vw"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <span className="block aspect-[4/3] w-full bg-blush/40" />
                )}
                <span className="absolute inset-0 bg-linear-to-t from-ink/85 via-ink/30 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-3">
                  <span className="font-display block text-base leading-tight text-cream drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)] sm:text-lg">
                    {category.name}
                  </span>
                </span>
                {active ? (
                  <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-terracotta text-[11px] text-cream" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      <ul id="hybrid-service-list" className="mt-6 scroll-mt-28 space-y-3">
        {visible.map((service) => (
          <ServicePickRow
            key={service.id}
            service={service}
            selected={service.id === selectedId}
            searching={searching}
            categoryName={
              categories.find((category) => category.id === service.categoryId)?.name ?? ""
            }
            price={priceLabel(service.price, service.priceKind, fromLabel)}
            channelLabel={
              service.bookingChannel === "online"
                ? t("booking.channel.online")
                : t("booking.channel.whatsapp")
            }
            onSelect={() => setSelectedId(service.id)}
          />
        ))}
      </ul>

      {visible.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-line bg-blush/20 px-4 py-6 text-center text-sm text-ink-soft">
          {t("booking.service.empty")}
        </p>
      ) : null}

      <div className="sticky bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 mt-8 border-t border-line bg-cream/95 pt-4 backdrop-blur-md sm:static sm:bottom-auto sm:border-0 sm:bg-transparent sm:pt-8 sm:backdrop-blur-none">
        {selected?.bookingChannel === "online" ? (
          <button
            type="button"
            onClick={() => setOnlineServiceId(selected.id)}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-terracotta px-6 text-[11px] font-medium tracking-[0.22em] text-cream uppercase shadow-soft transition-all duration-300 hover:bg-rose hover:shadow-glow"
          >
            {t("booking.online.cta")}
          </button>
        ) : whatsappHref ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-terracotta px-6 text-[11px] font-medium tracking-[0.22em] text-cream uppercase shadow-soft transition-all duration-300 hover:bg-rose hover:shadow-glow"
          >
            <WhatsAppIcon className="h-4 w-4" />
            {t("booking.whatsapp.cta")}
          </a>
        ) : (
          <p className="rounded-2xl border border-dashed border-line px-4 py-4 text-center text-sm text-ink-soft">
            {t("booking.whatsapp.pick")}
          </p>
        )}
      </div>

    </div>
  );
}

function ServicePickRow({
  service,
  selected,
  searching,
  categoryName,
  price,
  channelLabel,
  onSelect,
}: {
  service: ServiceDto;
  selected: boolean;
  searching: boolean;
  categoryName: string;
  price: string;
  channelLabel: string;
  onSelect: () => void;
}) {
  return (
    <li id={`service-${service.id}`} className="scroll-mt-28">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-4 text-left transition-colors sm:px-5 ${
          selected
            ? "border-terracotta bg-blush/40"
            : "border-line bg-white/55 hover:border-terracotta/50 hover:bg-blush/25"
        }`}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-snug font-medium text-ink">
            {service.name}
          </span>
          <span className="mt-1 block text-[11px] tracking-[0.12em] text-ink-soft uppercase">
            {channelLabel}
            {searching ? ` · ${categoryName}` : ""}
          </span>
          {/* The description written in the admin, shown once the client picks the service. */}
          {selected && service.description?.trim() ? (
            <span className="mt-2.5 block text-sm leading-relaxed text-ink-soft normal-case">
              {service.description}
            </span>
          ) : null}
        </span>
        <span className="font-display shrink-0 text-lg text-terracotta">{price}</span>
      </button>
    </li>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-soft/60"
      fill="none"
    >
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
