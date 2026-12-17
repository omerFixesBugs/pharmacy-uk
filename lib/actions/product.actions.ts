import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";

/*
 * Server-only data access for the storefront.
 *
 * These are deliberately NOT marked "use server". That directive turns a
 * function into a public POST endpoint meant for mutations. Reads called from
 * Server Components are better as plain server functions: never exposed to the
 * browser, and compatible with static caching. `import "server-only"` makes the
 * build fail if a client component ever imports this file.
 *
 * Caching, in two layers:
 *  1. Pages export `revalidate = 60` (ISR), so each page is served from cache
 *     and rebuilt in the background at most once a minute. Stock labels are
 *     therefore never more than ~60s stale.
 *  2. React `cache()` dedupes within one render. generateMetadata and the
 *     page both call the same getter, but only one database query runs.
 *
 * Errors: a real database failure THROWS, so the error boundary (app/error.tsx)
 * shows and ISR keeps serving the last good page instead of caching a broken
 * one. "Not found" returns null, so the page can call notFound() and send a 404.
 */

export type StockStatus = "In Stock" | "Out of Stock";

/** Fields needed for a product card. */
export type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  price: number;
  regular_price: number | null;
  image_urls: string[];
  stock_status: StockStatus;
};

export type Product = ProductSummary & {
  description: string | null;
  meta_title: string | null;
  meta_description: string | null;
  category: { name: string; slug: string } | null;
};

export type CategoryWithProducts = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  products: ProductSummary[];
};

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  product_count: number;
};

export const PRODUCT_SUMMARY = "id, name, slug, price, regular_price, image_urls, stock_status";

// Same rule as the DB check constraint. Junk URLs get a 404 without a DB round trip.
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** A category plus its products (in-stock first, then A–Z), or null if no such category. */
export const getProductsByCategory = cache(
  async (siteId: string, categorySlug: string): Promise<CategoryWithProducts | null> => {
    if (!SLUG_RE.test(categorySlug)) return null;

    // One round trip: PostgREST embeds the related products via the FK.
    const { data, error } = await supabase
      .from("categories")
      .select(
        `id, name, slug, description, image_url, meta_title, meta_description,
         products (${PRODUCT_SUMMARY})`,
      )
      .eq("site", siteId)
      .eq("slug", categorySlug)
      // Enum order is 'In Stock' < 'Out of Stock', so available items lead.
      .order("stock_status", { referencedTable: "products" })
      .order("name", { referencedTable: "products" })
      .maybeSingle();

    if (error) throw new Error(`getProductsByCategory("${categorySlug}"): ${error.message}`);
    return data as CategoryWithProducts | null;
  },
);

/** Full product details plus its category (for breadcrumbs), or null if not found. */
export const getProductBySlug = cache(async (siteId: string, slug: string): Promise<Product | null> => {
  if (!SLUG_RE.test(slug)) return null;

  const { data, error } = await supabase
    .from("products")
    .select(
      `${PRODUCT_SUMMARY}, description, meta_title, meta_description,
       category:categories (name, slug)`,
    )
    .eq("site", siteId)
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`getProductBySlug("${slug}"): ${error.message}`);
  return data as Product | null;
});

/** All categories A–Z with their product counts (for the index page and homepage). */
export const getCategories = cache(async (siteId: string): Promise<CategorySummary[]> => {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_url, products(count)")
    .eq("site", siteId)
    .order("name");

  if (error) throw new Error(`getCategories: ${error.message}`);
  return (data ?? []).map(({ products, ...category }) => ({
    ...category,
    product_count: (products as { count: number }[])[0]?.count ?? 0,
  }));
});

/**
 * Homepage "Popular products".
 * ponytail: "popular" = newest in-stock items. Switch to an is_featured column
 * or a sales ranking once real order data exists.
 */
export const getPopularProducts = cache(async (siteId: string, limit = 8): Promise<ProductSummary[]> => {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SUMMARY)
    .eq("site", siteId)
    .eq("stock_status", "In Stock")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`getPopularProducts: ${error.message}`);
  return (data ?? []) as ProductSummary[];
});

/**
 * Slugs + last-modified dates for app/sitemap.ts. Empty categories are left
 * out: their pages are noindex (thin content), so listing them would conflict.
 * ponytail: one query per table, fine up to the 50k-URL sitemap limit.
 */
export async function getSitemapData(siteId: string) {
  const [products, categories] = await Promise.all([
    supabase.from("products").select("slug, updated_at").eq("site", siteId),
    supabase.from("categories").select("slug, updated_at, products(count)").eq("site", siteId),
  ]);
  if (products.error) throw new Error(`getSitemapData products: ${products.error.message}`);
  if (categories.error) throw new Error(`getSitemapData categories: ${categories.error.message}`);
  return {
    products: products.data as { slug: string; updated_at: string }[],
    categories: categories.data
      .filter((c) => ((c.products as { count: number }[])[0]?.count ?? 0) > 0)
      .map(({ slug, updated_at }) => ({ slug, updated_at: updated_at as string })),
  };
}

const MAX_SEARCH_RESULTS = 48;

/**
 * Reduce user input to letters, digits, spaces and hyphens. This is the
 * security boundary: it strips PostgREST filter syntax ( , . : ( ) " ) and
 * ILIKE wildcards ( % _ ), so a query can never alter the filter.
 */
export function normaliseSearchQuery(raw: string) {
  return raw
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

/**
 * Search pages read ?q=, so they render per request. The query results are
 * still cached for 60s per normalised term (the same freshness as product
 * pages), so popular searches don't hit the database every time.
 * ponytail: ILIKE scan is fine for a few thousand products. Move to Postgres
 * full-text search or pg_trgm once the catalogue or traffic grows.
 */
const searchProductsCached = unstable_cache(
  async (siteId: string, term: string): Promise<ProductSummary[]> => {
    const pattern = `"%${term}%"`; // quoted: the term may contain spaces
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_SUMMARY)
      .eq("site", siteId)
      .or(`name.ilike.${pattern},description.ilike.${pattern}`)
      .order("stock_status")
      .order("name")
      .limit(MAX_SEARCH_RESULTS);

    if (error) throw new Error(`searchProducts("${term}"): ${error.message}`);
    return (data ?? []) as ProductSummary[];
  },
  ["search-products"], // unstable_cache adds the arguments (siteId, term) to the key
  { revalidate: 60 },
);

/** Products whose name or description contains the query (in-stock first). */
export async function searchProducts(siteId: string, query: string): Promise<ProductSummary[]> {
  const term = normaliseSearchQuery(query);
  return term ? searchProductsCached(siteId, term) : [];
}
