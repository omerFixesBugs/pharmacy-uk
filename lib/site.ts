import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { normaliseHost } from "@/lib/site-host";

/*
 * Which website is this request for?
 *
 * Every website is a row in the `sites` table (supabase/migrations/003_sites.sql).
 * middleware.ts rewrites each storefront request to /<host>/<path>, so pages
 * live under app/[host]/ and receive the visitor's host as a route param.
 * That keeps pages statically cacheable per site (ISR): no headers() call.
 */

export type Site = {
  id: string;
  name: string;
  /** Absolute origin for canonicals, Open Graph, JSON-LD and the sitemap. */
  url: string;
  description: string;
  /** Digits only, international format (wa.me). Empty = WhatsApp buttons hidden. */
  whatsappNumber: string;
  googleSiteVerification: string | null;
  /**
   * UK law requires sites selling medicines online to show the MHRA
   * distance-selling logo linked to the register entry; registered pharmacies
   * must also show their GPhC number, address and superintendent. Null = "To be added".
   */
  compliance: {
    mhraRegisterUrl: string | null;
    mhraLogoUrl: string | null;
    gphcNumber: string | null;
    superintendent: string | null;
    address: string | null;
  };
  /** True once every legally required detail is filled in. */
  complianceComplete: boolean;
};

/** What client components may know about a site (passed as props, never the whole row). */
export type SiteContact = Pick<Site, "id" | "name" | "whatsappNumber">;

const SITE_COLUMNS =
  "id, domain, name, description, whatsapp_number, gphc_number, superintendent, registered_address, mhra_register_url, mhra_logo_url, google_site_verification";

type SiteRow = {
  id: string;
  domain: string | null;
  name: string;
  description: string;
  whatsapp_number: string;
  gphc_number: string | null;
  superintendent: string | null;
  registered_address: string | null;
  mhra_register_url: string | null;
  mhra_logo_url: string | null;
  google_site_verification: string | null;
};

const SITE_ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isLocal = (host: string) =>
  host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");

/**
 * Hosts that aren't a customer domain: local dev and Vercel's own *.vercel.app
 * URLs (previews). They show the default site, or `<site-id>.localhost` picks
 * one in dev. robots.txt blocks them from search engines.
 */
const isPreviewHost = (host: string) => isLocal(host) || host.endsWith(".vercel.app");

function toSite(row: SiteRow, host: string): Site {
  const url = row.domain
    ? `https://${row.domain}`
    : isLocal(host)
      ? `http://${host}:${process.env.PORT || 3000}`
      : `https://${host}`;
  const compliance = {
    mhraRegisterUrl: row.mhra_register_url || null,
    mhraLogoUrl: row.mhra_logo_url || null,
    gphcNumber: row.gphc_number || null,
    superintendent: row.superintendent || null,
    address: row.registered_address || null,
  };
  return {
    id: row.id,
    name: row.name,
    url,
    description: row.description,
    whatsappNumber: row.whatsapp_number,
    googleSiteVerification: row.google_site_verification || null,
    compliance,
    complianceComplete: Object.values(compliance).every(Boolean),
  };
}

/** The site for a host, or null if no site uses it. Deduped per render. */
export const getSite = cache(async (rawHost: string): Promise<Site | null> => {
  const host = normaliseHost(decodeURIComponent(rawHost));
  if (!host) return null;

  // www.example.co.uk and example.co.uk are the same site.
  const alt = host.startsWith("www.") ? host.slice(4) : `www.${host}`;
  const byDomain = await supabase.from("sites").select(SITE_COLUMNS).in("domain", [host, alt]).limit(1).maybeSingle();
  if (byDomain.error) throw new Error(`getSite("${host}"): ${byDomain.error.message}`);
  if (byDomain.data) return toSite(byDomain.data as SiteRow, host);
  if (!isPreviewHost(host)) return null;

  // site2.localhost → site "site2"; otherwise the default site.
  const sub = host.endsWith(".localhost") ? host.slice(0, -".localhost".length) : "";
  const id = SITE_ID_RE.test(sub) ? sub : process.env.DEFAULT_SITE_ID || "main";
  const byId = await supabase.from("sites").select(SITE_COLUMNS).eq("id", id).maybeSingle();
  if (byId.error) throw new Error(`getSite("${host}"): ${byId.error.message}`);
  return byId.data ? toSite(byId.data as SiteRow, host) : null;
});

/** For pages under app/[host]: the site, or a 404 for unknown domains. */
export async function requireSite(params: Promise<{ host: string }>) {
  const site = await getSite((await params).host);
  if (!site) notFound();
  return site;
}

export const siteContact = ({ id, name, whatsappNumber }: Site): SiteContact => ({ id, name, whatsappNumber });

/** The site a dashboard page is editing, as its client components need it. */
export type AdminSite = { id: string; name: string; storeUrl: string | null };

/**
 * Where to view a site from the dashboard: its domain, or <id>.localhost in
 * local dev. Null = no domain yet, so there is nothing to link to.
 */
export function storeUrl(id: string, domain: string | null) {
  if (domain) return `https://${domain}`;
  return process.env.NODE_ENV === "development" ? `http://${id}.localhost:${process.env.PORT || 3000}` : null;
}
