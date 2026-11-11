import type { Metadata } from "next";
import { site } from "@/lib/site";

// Never index or cache the admin area.
export const metadata: Metadata = {
  title: { default: "Admin", template: `%s | ${site.name} Admin` },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

/**
 * data-admin hides the storefront header, footer and WhatsApp button
 * (CSS rule in app/globals.css), for a distraction-free workspace without
 * moving every storefront page into a route group.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-admin className="min-h-dvh bg-muted">
      {children}
    </div>
  );
}
