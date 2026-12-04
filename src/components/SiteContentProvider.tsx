"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SITE_CONTENT, whatsappLink, type SiteContent } from "@/lib/site-content";

const SiteContentContext = createContext<SiteContent>(DEFAULT_SITE_CONTENT);

/** Hands the admin-edited content (photos, gallery) to client components. */
export function SiteContentProvider({
  content,
  children,
}: {
  content: SiteContent;
  children: ReactNode;
}) {
  return <SiteContentContext.Provider value={content}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}

/** WhatsApp chat link of the salon (as edited in the admin), with an optional message. */
export function useWhatsappBookingUrl() {
  const { salon } = useSiteContent();
  return (text?: string) => whatsappLink(salon, text);
}
