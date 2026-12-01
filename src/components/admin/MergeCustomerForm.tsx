"use client";

import { mergeCustomerAction } from "@/app/admin/actions";
import { ActionForm, LabelledField, SubmitButton, adminInput } from "./ui";

export type MergeCandidate = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  appointments: number;
};

const confirmText = (name: string) =>
  `Fusionner « ${name} » dans cette fiche ? Ses rendez-vous seront déplacés ici et l'autre fiche sera supprimée. Cette action est définitive.`;

/**
 * Folds another client record into this one. Likely duplicates (same phone or
 * email) are listed first; any other record can be picked from the list.
 */
export function MergeCustomerForm({
  keepId,
  duplicates,
  others,
}: {
  keepId: string;
  duplicates: MergeCandidate[];
  others: MergeCandidate[];
}) {
  return (
    <div className="space-y-5">
      {duplicates.length ? (
        <ul className="space-y-3">
          {duplicates.map((candidate) => (
            <li
              key={candidate.id}
              className="rounded-2xl border border-line bg-white/55 px-4 py-3 text-sm"
            >
              <p className="text-ink">{candidate.name}</p>
              <p className="mt-0.5 text-xs text-ink-soft">
                {candidate.phone}
                {candidate.email ? ` · ${candidate.email}` : ""} · {candidate.appointments} rdv
              </p>
              <ActionForm action={mergeCustomerAction} className="mt-2">
                <input type="hidden" name="keepId" value={keepId} />
                <input type="hidden" name="dropId" value={candidate.id} />
                <SubmitButton variant="ghost" confirm={confirmText(candidate.name)}>
                  Fusionner dans cette fiche
                </SubmitButton>
              </ActionForm>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">
          Aucun doublon évident (même téléphone ou même email).
        </p>
      )}

      {others.length ? (
        <ActionForm action={mergeCustomerAction} className="border-t border-line pt-5">
          <input type="hidden" name="keepId" value={keepId} />
          <LabelledField label="Fusionner une autre fiche">
            <select name="dropId" required defaultValue="" className={adminInput}>
              <option value="" disabled>
                Choisir une fiche…
              </option>
              {others.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name} · {candidate.phone} · {candidate.appointments} rdv
                </option>
              ))}
            </select>
          </LabelledField>
          <SubmitButton
            variant="ghost"
            className="mt-3"
            confirm="Fusionner la fiche choisie dans celle-ci ? Ses rendez-vous seront déplacés ici et l'autre fiche sera supprimée. Cette action est définitive."
          >
            Fusionner
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
