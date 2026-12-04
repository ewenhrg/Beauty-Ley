"use client";

import { useState } from "react";
import { resetSalonInfoAction, saveSalonInfoAction } from "@/app/admin/actions";
import type { SalonData } from "@/lib/site-content";
import { weekdayLabel } from "@/lib/time";
import { ActionForm, LabelledField, SubmitButton, adminInput } from "./ui";

/** Monday first, as the team reads a week; values stay 0 = Sunday … 6 = Saturday. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-[1.25rem] border border-line bg-white/60 p-4 sm:p-5">
      <legend className="px-2 text-[10px] tracking-[0.2em] text-rose uppercase">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function DayRow({ day, slot }: { day: number; slot?: { opens: string; closes: string } }) {
  const [closed, setClosed] = useState(!slot);
  return (
    <div className="grid grid-cols-[110px_1fr] items-center gap-3 sm:col-span-2 sm:grid-cols-[140px_auto_1fr_1fr]">
      <span className="text-sm text-ink capitalize">{weekdayLabel(day, false, "fr-FR")}</span>
      <label className="flex items-center gap-2 text-xs text-ink-soft">
        <input
          type="checkbox"
          name={`closed-${day}`}
          checked={closed}
          onChange={(event) => setClosed(event.target.checked)}
          className="h-4 w-4 accent-[#c17a5c]"
        />
        Fermé
      </label>
      <input
        type="time"
        name={`opens-${day}`}
        defaultValue={slot?.opens ?? "10:00"}
        disabled={closed}
        aria-label={`Ouverture ${weekdayLabel(day, false, "fr-FR")}`}
        className={`${adminInput} col-start-2 disabled:opacity-40 sm:col-start-auto`}
      />
      <input
        type="time"
        name={`closes-${day}`}
        defaultValue={slot?.closes ?? "20:00"}
        disabled={closed}
        aria-label={`Fermeture ${weekdayLabel(day, false, "fr-FR")}`}
        className={`${adminInput} col-start-2 disabled:opacity-40 sm:col-start-auto`}
      />
    </div>
  );
}

export function SalonInfoForm({ salon, custom }: { salon: SalonData; custom: boolean }) {
  const whatsappNumber = `+${salon.social.whatsapp.href.replace(/\D/g, "")}`;
  return (
    <div className="space-y-4">
      <ActionForm action={saveSalonInfoAction} className="space-y-4">
        <Section title="Contact">
          <LabelledField label="Téléphone (pour les appels)">
            <input name="phone" defaultValue={salon.phone} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Téléphone tel qu'affiché">
            <input name="phoneDisplay" defaultValue={salon.phoneDisplay} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Numéro WhatsApp (avec l'indicatif, ex. +20…)">
            <input name="whatsappNumber" defaultValue={whatsappNumber} required className={adminInput} />
          </LabelledField>
          <LabelledField label="WhatsApp tel qu'affiché">
            <input name="whatsappDisplay" defaultValue={salon.social.whatsapp.handle} required className={adminInput} />
          </LabelledField>
        </Section>

        <Section title="Adresse">
          <LabelledField label="Rue / bâtiment" className="sm:col-span-2">
            <input name="street" defaultValue={salon.address.street} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Ville">
            <input name="locality" defaultValue={salon.address.locality} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Région">
            <input name="region" defaultValue={salon.address.region} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Code postal">
            <input name="postalCode" defaultValue={salon.address.postalCode} required className={adminInput} />
          </LabelledField>
        </Section>

        <Section title="Horaires affichés sur le site">
          <p className="text-xs leading-relaxed text-ink-soft sm:col-span-2">
            Ce sont les horaires montrés aux clientes et à Google. Les créneaux de réservation en
            ligne se règlent séparément dans Paramètres et dans le planning de l&apos;équipe.
          </p>
          {WEEK.map((day) => (
            <DayRow key={day} day={day} slot={salon.openingHours.find((entry) => entry.day === day)} />
          ))}
        </Section>

        <Section title="Réseaux sociaux">
          <LabelledField label="Lien Instagram">
            <input name="instagramUrl" type="url" defaultValue={salon.social.instagram.href} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Nom affiché Instagram">
            <input name="instagramHandle" defaultValue={salon.social.instagram.handle} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Lien Facebook">
            <input name="facebookUrl" type="url" defaultValue={salon.social.facebook.href} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Nom affiché Facebook">
            <input name="facebookHandle" defaultValue={salon.social.facebook.handle} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Lien Snapchat">
            <input name="snapchatUrl" type="url" defaultValue={salon.social.snapchat.href} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Nom affiché Snapchat">
            <input name="snapchatHandle" defaultValue={salon.social.snapchat.handle} required className={adminInput} />
          </LabelledField>
        </Section>

        <Section title="Google">
          <LabelledField label="Lien Google Maps (itinéraire)">
            <input name="mapsUrl" type="url" defaultValue={salon.location.mapsUrl} required className={adminInput} />
          </LabelledField>
          <LabelledField label="Lien de la fiche Google (avis)">
            <input name="placeUrl" type="url" defaultValue={salon.location.placeUrl} required className={adminInput} />
          </LabelledField>
        </Section>

        <SubmitButton>Enregistrer les informations</SubmitButton>
      </ActionForm>

      {custom ? (
        <ActionForm action={resetSalonInfoAction}>
          <SubmitButton
            variant="ghost"
            confirm="Remettre toutes les informations d'origine (téléphone, adresse, horaires, liens) ?"
          >
            Remettre les informations d&apos;origine
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
