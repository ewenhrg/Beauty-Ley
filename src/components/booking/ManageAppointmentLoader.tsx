"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BookingApiError, fetchAppointment } from "@/lib/booking-client";
import type { AppointmentDto } from "@/lib/booking-types";
import { useT } from "@/i18n/I18nProvider";
import { ManageAppointment } from "./ManageAppointment";
import { Notice, Skeleton } from "./ui";

type Result =
  | { key: string; appointment: AppointmentDto; error: null }
  | { key: string; appointment: null; error: string };

/**
 * The public pages are prerendered (the locale layout is force-static), which
 * leaves `searchParams` empty on the server. The manage token therefore has to
 * be read in the browser, then the appointment is loaded through the API.
 */
export function ManageAppointmentLoader({ reference }: { reference: string }) {
  const t = useT();
  const token = useSearchParams().get("t") ?? "";
  const key = `${reference}|${token}`;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetchAppointment(reference, token, controller.signal)
      .then((appointment) => setResult({ key, appointment, error: null }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          key,
          appointment: null,
          error: error instanceof BookingApiError ? error.message : t("page.manage.missing"),
        });
      });
    return () => controller.abort();
  }, [key, reference, token, t]);

  if (!token) return <Notice tone="error">{t("manage.incomplete")}</Notice>;

  if (!result || result.key !== key) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-[1.75rem]" />
      </div>
    );
  }

  if (!result.appointment) return <Notice tone="error">{result.error}</Notice>;

  const { appointment } = result;
  const windowHours = Math.round(
    (Date.parse(appointment.startAt) - Date.parse(appointment.cancellationDeadline)) / 3_600_000,
  );

  return (
    <ManageAppointment appointment={appointment} token={token} cancellationWindowHours={windowHours} />
  );
}
