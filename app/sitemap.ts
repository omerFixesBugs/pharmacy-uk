import type { MetadataRoute } from "next";
import { getSitemapData } from "@/lib/actions/product.actions";
import { site } from "@/lib/site";

// Rebuilt at most hourly; new products also reach Google via category pages.
export const revalidate = 3600;

/** /sitemap.xml: every indexable page. Legal drafts, cart, search and admin are excluded (noindex). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories } = await getSitemapData();
  const url = (path: string) => `${site.url}${path}`;

  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url("/categories"), changeFrequency: "weekly", priority: 0.8 },
    { url: url("/delivery"), changeFrequency: "monthly", priority: 0.3 },
    ...categories.map((c) => ({
      url: url(`/category/${c.slug}`),
      lastModified: c.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: url(`/product/${p.slug}`),
      lastModified: p.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
