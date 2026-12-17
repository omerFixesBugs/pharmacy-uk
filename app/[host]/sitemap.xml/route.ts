import { notFound } from "next/navigation";
import { getSitemapData } from "@/lib/actions/product.actions";
import { getSite } from "@/lib/site";

// Rebuilt at most hourly per site; new products also reach Google via category pages.
export const revalidate = 3600;

type Ctx = { params: Promise<{ host: string }> };

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** /sitemap.xml: every indexable page. Legal drafts, cart, search and admin are excluded (noindex). */
export async function GET(_req: Request, { params }: Ctx) {
  const site = await getSite((await params).host);
  if (!site) notFound();
  const { products, categories } = await getSitemapData(site.id);

  const entries: { path: string; lastmod?: string; changefreq: string; priority: number }[] = [
    { path: "/", changefreq: "daily", priority: 1 },
    { path: "/categories", changefreq: "weekly", priority: 0.8 },
    { path: "/delivery", changefreq: "monthly", priority: 0.3 },
    ...categories.map((c) => ({ path: `/category/${c.slug}`, lastmod: c.updated_at, changefreq: "weekly", priority: 0.8 })),
    ...products.map((p) => ({ path: `/product/${p.slug}`, lastmod: p.updated_at, changefreq: "weekly", priority: 0.6 })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) =>
      `<url><loc>${xml(site.url + e.path)}</loc>${e.lastmod ? `<lastmod>${new Date(e.lastmod).toISOString()}</lastmod>` : ""}<changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`,
  )
  .join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

// Enables the hourly cache above for every host (rendered on first request).
export async function generateStaticParams() {
  return [];
}
