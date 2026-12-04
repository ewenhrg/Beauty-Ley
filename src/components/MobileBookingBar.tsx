"use client";

import { usePathname } from "next/navigation";
import { BookingButton } from "./BookingButton";
import { splitLocale } from "@/i18n/paths";

export function MobileBookingBar() {
  // Compare without the language prefix: /fr/reservation is the booking page too,
  // where this bar would only cover the page's own booking button.
  const { path } = splitLocale(usePathname());
  if (path.startsWith("/rendez-vous") || path.startsWith("/reservation")) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
      <BookingButton className="min-h-12 w-full" />
    </div>
  );
}
