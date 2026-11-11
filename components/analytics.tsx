"use client";

import { useEffect } from "react";
import { Analytics, track } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";

/*
 * Cookie-free analytics (no consent banner needed) + real-user Core Web Vitals.
 * Only collects data when deployed on Vercel; does nothing locally.
 *
 * Leads: every sale starts as a WhatsApp chat, so each WhatsApp click is
 * recorded as a "WhatsApp click" event with where it came from. One listener
 * covers every WhatsApp link on the site, so new buttons are tracked
 * automatically. (Custom events show in Vercel on the Pro plan.)
 */
export function SiteAnalytics() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="https://wa.me/"]');
      if (!link) return;
      const path = window.location.pathname;
      const source = link.dataset.whatsapp
        ? "floating button"
        : link.closest("footer")
          ? "footer"
          : path.startsWith("/cart")
            ? "cart checkout"
            : path.startsWith("/product/")
              ? "product enquiry"
              : "page button";
      track("WhatsApp click", { source, path });
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      {/* Admin pages are staff, not customers: keep them out of the numbers. */}
      <Analytics beforeSend={(e) => (new URL(e.url).pathname.startsWith("/admin") ? null : e)} />
      <SpeedInsights />
    </>
  );
}
