import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGrid } from "@/components/product-grid";
import { getProductsByCategory } from "@/lib/actions/product.actions";
import { requireSite } from "@/lib/site";

// ISR: built on first visit, served from cache, refreshed at most every 60s.
export const revalidate = 60;
// An empty list = pre-build nothing, but cache each category page on first request.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ host: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await requireSite(params);
  const { slug } = await params;
  const category = await getProductsByCategory(site.id, slug);
  if (!category) return {}; // page calls notFound()

  const title = category.meta_title ?? category.name;
  const description =
    category.meta_description ??
    category.description?.slice(0, 160) ??
    `Shop ${category.name} from ${site.name}, a trusted UK online pharmacy.`;
  const url = `/category/${category.slug}`;

  return {
    // An admin-written meta_title is used verbatim; a fallback name gets the
    // " | Site Name" suffix from the root layout's title template.
    title: category.meta_title ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_GB",
      url,
      title,
      description,
      images: category.image_url ? [category.image_url] : undefined,
    },
    // Thin-content guard: an empty category is not worth indexing yet.
    robots: category.products.length === 0 ? { index: false, follow: true } : undefined,
  };
}

export default async function CategoryPage({ params }: Props) {
  const site = await requireSite(params);
  const { slug } = await params;
  const category = await getProductsByCategory(site.id, slug);
  if (!category) notFound();

  const { products } = category;

  return (
    <div className="container py-8 md:py-12">
      <Breadcrumbs siteUrl={site.url} items={[{ name: "Home", href: "/" }, { name: category.name }]} />

      <header className="mt-6 max-w-2xl">
        <h1 className="text-3xl md:text-4xl">{category.name}</h1>
        {category.description && (
          <p className="mt-3 text-base leading-relaxed text-muted-foreground md:text-lg">
            {category.description}
          </p>
        )}
        <p className="mt-4 text-sm text-muted-foreground">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
      </header>

      {products.length > 0 ? (
        <div className="mt-8">
          <ProductGrid products={products} />
        </div>
      ) : (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed bg-muted px-6 py-16 text-center">
          <PackageSearch aria-hidden className="size-10 text-primary/40" strokeWidth={1.5} />
          <h2 className="mt-4 text-lg">New products coming soon</h2>
          <p className="mt-2 max-w-sm text-muted-foreground">
            We&apos;re stocking this range now. Message us on WhatsApp and we&apos;ll help you find
            what you need.
          </p>
          <Link href="/" className="mt-6 text-sm font-semibold text-primary hover:underline">
            Back to home
          </Link>
        </div>
      )}
    </div>
  );
}
