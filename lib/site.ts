/**
 * Site-wide constants used by metadata, the header, the footer and WhatsApp.
 * Everything that differs between the client's websites comes from env vars
 * (see .env.example), so each site is the same code with its own settings.
 */

/**
 * Absolute origin for canonicals, Open Graph, JSON-LD and the sitemap.
 * Set NEXT_PUBLIC_SITE_URL to the real domain. On Vercel, the project's
 * production domain is used automatically if it isn't set.
 */
function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

/** Which website this deploy is. Every query is scoped to it (see supabase/migrations/002_multisite.sql). */
const SITE_ID = process.env.SITE_ID || "main";
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(SITE_ID)) throw new Error(`SITE_ID "${SITE_ID}" must be lowercase letters, numbers and hyphens`);

export const site = {
  id: SITE_ID,
  name: process.env.NEXT_PUBLIC_SITE_NAME || "CarePoint Pharmacy",
  url: siteUrl(),
  description:
    "Trusted UK online pharmacy. Genuine medicines and healthcare essentials, delivered fast and discreetly.",
  // International format, digits only, no "+" (wa.me requirement), e.g. 447700900123
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
};

/**
 * Regulatory details shown in the footer. UK law requires sites selling
 * medicines online to show the MHRA distance-selling logo linked to the
 * business's register entry; registered pharmacies must also show their GPhC
 * number, address and superintendent pharmacist. Unset = "To be added".
 */
export const compliance = {
  mhraRegisterUrl: process.env.SITE_MHRA_REGISTER_URL || null,
  mhraLogoUrl: process.env.SITE_MHRA_LOGO_URL || null, // the logo image the MHRA issues to the business
  gphcNumber: process.env.SITE_GPHC_NUMBER || null,
  superintendent: process.env.SITE_SUPERINTENDENT || null, // "Name (GPhC 2xxxxxx)"
  address: process.env.SITE_REGISTERED_ADDRESS || null,
};

/** True once every legally required detail is filled in. */
export const complianceComplete = Object.values(compliance).every(Boolean);
