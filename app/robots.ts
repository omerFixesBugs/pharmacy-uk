import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** Non-production deploys (Vercel previews) are hidden from search engines entirely. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/cart", "/search"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
