import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Schibsted_Grotesk } from "next/font/google";
import { SiteAnalytics } from "@/components/analytics";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { site } from "@/lib/site";
import "./globals.css";

/**
 * Self-hosted at build time by next/font: no request to Google at runtime and
 * size-adjusted fallback metrics, so no layout shift (CLS) when it swaps in.
 */
// Body: designed by the Braille Institute for low-vision readers. Medicine
// names and dosages must be unmistakable (Il1, 0O, 5S are all distinct).
const sans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-sans",
});

// Headings: sturdy, slightly condensed grotesk.
const display = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
  variable: "--font-display",
});

/**
 * Site-wide SEO defaults. Pages override title/description (e.g. from the
 * products.meta_title / meta_description columns) via generateMetadata.
 * Canonical URLs are set per page, never here. A root canonical would point
 * every page at the homepage.
 */
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | UK Online Pharmacy`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  creator: site.name,
  publisher: site.name,
  // Favicon: app/icon.svg is picked up automatically by Next.js.
  appleWebApp: { title: site.name },
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: site.name,
    title: `${site.name} | UK Online Pharmacy`,
    description: site.description,
  },
  twitter: { card: "summary_large_image", title: site.name, description: site.description },
  robots: { index: true, follow: true },
  // Google Search Console "HTML tag" verification: set GOOGLE_SITE_VERIFICATION to the content value.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  formatDetection: { telephone: false }, // stop iOS turning prices/codes into links
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the WhatsApp button use safe-area insets
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${sans.variable} ${display.variable}`}>
      <body className="flex min-h-dvh flex-col font-sans">
        {/* Keyboard and screen-reader users can jump past the header. */}
        <a
          href="#main"
          className="sr-only z-[60] rounded-xl bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>

        <SiteHeader />

        <main id="main" className="flex-1">
          {children}
        </main>

        <SiteFooter />

        <WhatsAppButton />
        <SiteAnalytics />
      </body>
    </html>
  );
}
