import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { ProductGrid } from "@/components/product-grid";
import { SearchForm } from "@/components/site-header";
import { searchProducts } from "@/lib/actions/product.actions";
import { requireSite } from "@/lib/site";

type Props = { params: Promise<{ host: string }>; searchParams: Promise<{ q?: string | string[] }> };

/** ?q=a&q=b arrives as an array; use the first value. */
async function readQuery(searchParams: Props["searchParams"]) {
  const { q } = await searchParams;
  return (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 80) ?? "";
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await readQuery(searchParams);
  return {
    title: query ? `Search results for "${query}"` : "Search",
    // Endless ?q= variations are thin, duplicate pages. Keep them out of the
    // index, but let Google follow the links to the real product pages.
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const site = await requireSite(params);
  const query = await readQuery(searchParams);
  const results = query ? await searchProducts(site.id, query) : [];

  return (
    <div className="container py-8 md:py-12">
      <header className="max-w-2xl">
        <h1 className="text-3xl md:text-4xl">
          {query ? (
            <>
              Results for <span className="text-primary">&ldquo;{query}&rdquo;</span>
            </>
          ) : (
            "Search our pharmacy"
          )}
        </h1>
        {/* key: re-mount on a new query so the pre-filled value updates. */}
        <SearchForm key={query} defaultValue={query} className="mt-5" />
        {query && (
          <p className="mt-4 text-sm text-muted-foreground" role="status">
            {results.length} {results.length === 1 ? "product" : "products"} found
          </p>
        )}
      </header>

      {results.length > 0 ? (
        <div className="mt-8">
          <ProductGrid products={results} />
        </div>
      ) : (
        query && (
          <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed bg-muted px-6 py-16 text-center">
            <SearchX aria-hidden className="size-10 text-primary/40" strokeWidth={1.5} />
            <h2 className="mt-4 text-lg">No products found</h2>
            <p className="mt-2 max-w-sm text-muted-foreground">
              Try a shorter or different word: a brand name, active ingredient or symptom. Or
              message us on WhatsApp and we&apos;ll help you find it.
            </p>
            <Link
              href="/categories"
              className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
            >
              Browse categories
            </Link>
          </div>
        )
      )}
    </div>
  );
}
