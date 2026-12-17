import { getSite } from "@/lib/site";

type Ctx = { params: Promise<{ host: string }> };

// Search and AI-assistant crawlers are welcome on the storefront; only private pages are off limits.
export async function GET(_req: Request, { params }: Ctx) {
  const site = await getSite((await params).host);
  // Unknown domains, *.vercel.app previews and localhost stay out of search engines entirely.
  const isCustomerDomain = site && !/^http:|\.vercel\.app$/.test(site.url);
  const body =
    site && isCustomerDomain && process.env.VERCEL_ENV !== "preview"
      ? ["User-agent: *", "Allow: /", "Disallow: /admin", "Disallow: /cart", "Disallow: /search", "", `Sitemap: ${site.url}/sitemap.xml`, `Host: ${site.url}`]
      : ["User-agent: *", "Disallow: /"];
  return new Response(body.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
