"use client";

import { useEffect, useState } from "react";
import {
  addGalleryPhotoAction,
  moveGalleryPhotoAction,
  removeGalleryPhotoAction,
  resetGalleryAction,
  resetSiteImageAction,
  saveSiteImageAction,
  updateGalleryPhotoAction,
  addReviewAction,
  removeReviewAction,
  saveReviewsSummaryAction,
} from "@/app/admin/actions";
import type { ReviewsContent, SiteGalleryItem } from "@/lib/site-content";
import { ActionForm, LabelledField, SubmitButton, adminInput } from "./ui";

export type ImageSlotView = {
  slot: string;
  label: string;
  hint?: string;
  current: string;
  custom: boolean;
};

const GROUP_LABELS = { salon: "Le salon", work: "Réalisation" } as const;
const SPAN_OPTIONS = [
  { value: "normal", label: "Normale" },
  { value: "tall", label: "Haute" },
  { value: "wide", label: "Large" },
  { value: "featured", label: "Mise en avant" },
] as const;

/** Local preview of the file picked, before it is sent. */
function usePreview() {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  const onPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPreview(file ? URL.createObjectURL(file) : null);
  };
  return { preview, onPick };
}

function Thumb({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    // Admin preview of any URL (local file, upload, Blob): no optimisation needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" className={`bg-blush/30 object-cover ${className}`} />
  );
}

export function ImageSlotCard({ view }: { view: ImageSlotView }) {
  const { preview, onPick } = usePreview();
  return (
    <article className="flex flex-col overflow-hidden rounded-[1.25rem] border border-line bg-white/70">
      <div className="relative">
        <Thumb src={preview ?? view.current} alt={view.label} className="aspect-[4/3] w-full" />
        <span
          className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase ${
            preview
              ? "bg-gold text-ink"
              : view.custom
                ? "bg-terracotta text-cream"
                : "bg-white/85 text-ink-soft"
          }`}
        >
          {preview ? "Aperçu — pas encore envoyé" : view.custom ? "Personnalisée" : "Photo d'origine"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-sm font-medium text-ink">{view.label}</h3>
        {view.hint ? <p className="mt-1 text-xs leading-relaxed text-ink-soft">{view.hint}</p> : null}
        <ActionForm action={saveSiteImageAction} encType="multipart/form-data" className="mt-4" resetOnSuccess>
          <input type="hidden" name="slot" value={view.slot} />
          <input
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={onPick}
            className="block w-full text-xs text-ink-soft file:mr-3 file:rounded-lg file:border-0 file:bg-blush/50 file:px-3 file:py-2 file:text-[10px] file:tracking-[0.16em] file:text-ink file:uppercase"
          />
          <SubmitButton className="mt-3 w-full">Remplacer la photo</SubmitButton>
        </ActionForm>
        {view.custom ? (
          <ActionForm action={resetSiteImageAction} className="mt-2">
            <input type="hidden" name="slot" value={view.slot} />
            <SubmitButton variant="ghost" className="w-full" confirm="Remettre la photo d'origine à cet endroit ?">
              Remettre la photo d&apos;origine
            </SubmitButton>
          </ActionForm>
        ) : null}
      </div>
    </article>
  );
}

function GalleryAddForm() {
  const { preview, onPick } = usePreview();
  return (
    <ActionForm
      action={addGalleryPhotoAction}
      encType="multipart/form-data"
      resetOnSuccess
      className="grid gap-4 rounded-[1.25rem] border border-dashed border-terracotta/40 bg-blush/15 p-4 sm:grid-cols-[160px_1fr]"
    >
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-white/70 text-center text-[10px] tracking-[0.16em] text-ink-soft uppercase">
        {preview ? <Thumb src={preview} alt="Aperçu" className="h-full w-full" /> : "Aperçu"}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <LabelledField label="Photo" className="sm:col-span-2">
          <input
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={onPick}
            className="block w-full text-xs text-ink-soft file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-[10px] file:tracking-[0.16em] file:text-ink file:uppercase"
          />
        </LabelledField>
        <LabelledField label="Description (pour Google et l'accessibilité)" className="sm:col-span-2">
          <input name="alt" required maxLength={160} placeholder="Ex. Ongles nude et doré, Beauty Ley" className={adminInput} />
        </LabelledField>
        <LabelledField label="Catégorie">
          <select name="group" defaultValue="work" className={adminInput}>
            <option value="work">{GROUP_LABELS.work}</option>
            <option value="salon">{GROUP_LABELS.salon}</option>
          </select>
        </LabelledField>
        <LabelledField label="Format">
          <select name="span" defaultValue="normal" className={adminInput}>
            {SPAN_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </LabelledField>
        <SubmitButton className="sm:col-span-2">Ajouter à la galerie</SubmitButton>
      </div>
    </ActionForm>
  );
}

function GalleryItemCard({
  item,
  first,
  last,
}: {
  item: SiteGalleryItem;
  first: boolean;
  last: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const smallButton =
    "rounded-lg border border-line bg-white/80 px-2.5 py-1.5 text-[10px] tracking-[0.12em] text-ink-soft uppercase transition-colors hover:border-terracotta/50 hover:text-ink disabled:opacity-30";
  return (
    <li className="overflow-hidden rounded-[1.25rem] border border-line bg-white/70">
      <Thumb src={item.src} alt={item.alt} className="aspect-square w-full" />
      <div className="p-3">
        <p className="line-clamp-2 text-xs text-ink">{item.alt}</p>
        <p className="mt-1 text-[10px] tracking-[0.14em] text-ink-soft uppercase">
          {GROUP_LABELS[item.group]}
          {item.span ? ` · ${SPAN_OPTIONS.find((option) => option.value === item.span)?.label}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <ActionForm action={moveGalleryPhotoAction}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="direction" value="up" />
            <button type="submit" disabled={first} className={smallButton} aria-label="Monter">
              ↑
            </button>
          </ActionForm>
          <ActionForm action={moveGalleryPhotoAction}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="direction" value="down" />
            <button type="submit" disabled={last} className={smallButton} aria-label="Descendre">
              ↓
            </button>
          </ActionForm>
          <button type="button" onClick={() => setEditing((value) => !value)} className={smallButton}>
            {editing ? "Fermer" : "Modifier"}
          </button>
          <ActionForm action={removeGalleryPhotoAction}>
            <input type="hidden" name="id" value={item.id} />
            <SubmitButton variant="danger" confirm="Retirer cette photo de la galerie ?">
              Retirer
            </SubmitButton>
          </ActionForm>
        </div>
        {editing ? (
          <ActionForm action={updateGalleryPhotoAction} className="mt-3 space-y-2 border-t border-line pt-3">
            <input type="hidden" name="id" value={item.id} />
            <input name="alt" defaultValue={item.alt} required maxLength={160} className={adminInput} />
            <div className="grid grid-cols-2 gap-2">
              <select name="group" defaultValue={item.group} className={adminInput}>
                <option value="work">{GROUP_LABELS.work}</option>
                <option value="salon">{GROUP_LABELS.salon}</option>
              </select>
              <select name="span" defaultValue={item.span ?? "normal"} className={adminInput}>
                {SPAN_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton className="w-full">Enregistrer</SubmitButton>
          </ActionForm>
        ) : null}
      </div>
    </li>
  );
}

export function GalleryManager({ items }: { items: SiteGalleryItem[] }) {
  return (
    <div className="space-y-6">
      {/* Keyed on the count: after an add, the form and its preview start fresh. */}
      <GalleryAddForm key={items.length} />
      {items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item, index) => (
            <GalleryItemCard key={item.id} item={item} first={index === 0} last={index === items.length - 1} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">La galerie est vide : ajoutez une première photo.</p>
      )}
      <ActionForm action={resetGalleryAction} className="border-t border-line pt-5">
        <SubmitButton
          variant="ghost"
          confirm="Remettre la galerie d'origine ? Les photos ajoutées et l'ordre choisi seront perdus."
        >
          Remettre la galerie d&apos;origine
        </SubmitButton>
      </ActionForm>
    </div>
  );
}

/** Google rating badge and reviews copied word for word from the Google profile. */
export function ReviewsEditor({ content }: { content: ReviewsContent }) {
  return (
    <div className="space-y-6">
      <ActionForm action={saveReviewsSummaryAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <LabelledField label="Note Google (ex. 4.7)">
          <input name="rating" type="number" min={1} max={5} step={0.1} defaultValue={content.rating} required className={adminInput} />
        </LabelledField>
        <LabelledField label="Nombre d'avis (laisser vide pour le masquer)">
          <input name="count" type="number" min={1} defaultValue={content.count ?? ""} className={adminInput} />
        </LabelledField>
        <SubmitButton>Enregistrer la note</SubmitButton>
      </ActionForm>

      <ActionForm
        action={addReviewAction}
        resetOnSuccess
        className="grid gap-3 rounded-[1.25rem] border border-dashed border-terracotta/40 bg-blush/15 p-4 sm:grid-cols-[1fr_120px]"
      >
        <p className="text-xs leading-relaxed text-ink-soft sm:col-span-2">
          Copiez les avis mot pour mot depuis la fiche Google (prénom + initiale, étoiles, texte).
          N&apos;écrivez ni ne modifiez jamais un avis vous-même.
        </p>
        <LabelledField label="Auteur (ex. Sara M.)">
          <input name="author" required maxLength={60} className={adminInput} />
        </LabelledField>
        <LabelledField label="Étoiles">
          <select name="rating" defaultValue="5" className={adminInput}>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {"★".repeat(value)}
              </option>
            ))}
          </select>
        </LabelledField>
        <LabelledField label="Texte de l'avis" className="sm:col-span-2">
          <textarea name="text" required maxLength={800} rows={3} className={`${adminInput} resize-y`} />
        </LabelledField>
        <SubmitButton className="sm:col-span-2">Ajouter l&apos;avis</SubmitButton>
      </ActionForm>

      {content.reviews.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {content.reviews.map((review) => (
            <li key={review.id} className="rounded-[1.25rem] border border-line bg-white/70 p-4">
              <p className="text-sm text-gold-deep">{"★".repeat(review.rating)}</p>
              <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-ink">“{review.text}”</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[10px] tracking-[0.16em] text-ink-soft uppercase">{review.author}</span>
                <ActionForm action={removeReviewAction}>
                  <input type="hidden" name="id" value={review.id} />
                  <SubmitButton variant="danger" confirm="Retirer cet avis du site ?">
                    Retirer
                  </SubmitButton>
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">
          Aucun avis affiché pour l&apos;instant : seule la note apparaît sur l&apos;accueil.
        </p>
      )}
    </div>
  );
}
