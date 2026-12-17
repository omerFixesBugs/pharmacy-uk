import type { Viewport } from "next";
import { Atkinson_Hyperlegible, Schibsted_Grotesk } from "next/font/google";
import { SiteAnalytics } from "@/components/analytics";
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
        {/* Storefront chrome and per-site metadata: app/[host]/layout.tsx. */}
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
