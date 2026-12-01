import type { Metadata } from "next";
import { Suspense } from "react";
import { ManageAppointmentLoader } from "@/components/booking/ManageAppointmentLoader";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/booking/ui";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("page.manage.title"),
    robots: { index: false, follow: false },
  };
}

type Props = {
  params: Promise<{ reference: string }>;
};

/**
 * The locale layout is force-static, so the server never sees `?t=` here: the
 * token is read in the browser and the appointment loaded through the API.
 */
export default async function AppointmentPage({ params }: Props) {
  const t = await getT();
  const { reference } = await params;

  return (
    <>
      <PageHeader eyebrow="Beauty Ley" title={t("page.manage.title")}>
        <p>{t("page.manage.lead")}</p>
      </PageHeader>
      <section className="relative">
        <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
          <Suspense fallback={<Skeleton className="h-64 w-full rounded-[1.75rem]" />}>
            <ManageAppointmentLoader reference={reference} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
