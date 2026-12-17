import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getSite, requireSite } from "@/lib/site";

type Props = { children: React.ReactNode; params: Promise<{ host: string }> };

/**
 * No hosts are known at build time. Returning [] still turns on ISR: each
 * site's pages render on first visit, then are served from cache.
 */
export async function generateStaticParams() {
  return [];
}

/**
 * Site-wide SEO defaults. Pages override title/description (e.g. from the
 * products.meta_title / meta_description columns) via generateMetadata.
 * Canonical URLs are set per page, never here. A root canonical would point
 * every page at the homepage.
 */
export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const site = await getSite((await params).host);
  if (!site) return {};
  return {
    metadataBase: new URL(site.url),
    title: { default: `${site.name} | UK Online Pharmacy`, template: `%s | ${site.name}` },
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
    // Google Search Console "HTML tag" verification, set per site in the dashboard.
    verification: site.googleSiteVerification ? { google: site.googleSiteVerification } : undefined,
    formatDetection: { telephone: false }, // stop iOS turning prices/codes into links
  };
}

export default async function StorefrontLayout({ children, params }: Props) {
  const site = await requireSite(params);
  return (
    <>
      {/* Keyboard and screen-reader users can jump past the header. */}
      <a
        href="#main"
        className="sr-only z-[60] rounded-xl bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <SiteHeader site={site} />

      <main id="main" className="flex-1">
        {children}
      </main>

      <SiteFooter site={site} />

      <WhatsAppButton site={site} />
    </>
  );
}
