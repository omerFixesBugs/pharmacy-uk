import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { ImagePlaceholder, Price, StockBadge } from "@/components/product-ui";
import { WhatsAppButton, WhatsAppEnquiry } from "@/components/whatsapp-button";
import { getProductBySlug, getProductsByCategory, type Product } from "@/lib/actions/product.actions";
import { ProductGrid } from "@/components/product-grid";
import { requireSite } from "@/lib/site";

// ISR: cached per product, refreshed at most every 60s (keeps stock labels fresh).
export const revalidate = 60;
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ host: string; slug: string }> };

/** Fallback description when no meta_description is set: first ~155 chars of the body. */
function summarise(product: Product, siteName: string) {
  return (
    product.meta_description ??
    product.description?.replace(/\s+/g, " ").slice(0, 155) ??
    `Buy ${product.name} from ${siteName}, a trusted UK online pharmacy.`
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await requireSite(params);
  const { slug } = await params;
  const product = await getProductBySlug(site.id, slug);
  if (!product) return {}; // page calls notFound()

  const title = product.meta_title ?? product.name;
  const description = summarise(product, site.name);
  const url = `/product/${product.slug}`;

  return {
    title: product.meta_title ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_GB",
      url,
      title,
      description,
      images: product.image_urls.slice(0, 4),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const site = await requireSite(params);
  const { slug } = await params;
  const product = await getProductBySlug(site.id, slug);
  if (!product) notFound();

  // "More in this category": same cached query the category page uses, in-stock first.
  const related = product.category
    ? ((await getProductsByCategory(site.id, product.category.slug))?.products ?? []).filter((p) => p.id !== product.id).slice(0, 4)
    : [];

  const [mainImage, ...moreImages] = product.image_urls;
  const outOfStock = product.stock_status === "Out of Stock";
  const url = new URL(`/product/${product.slug}`, site.url).toString();

  return (
    <div className="container py-8 md:py-12">
      <Breadcrumbs siteUrl={site.url}
        items={[
          { name: "Home", href: "/" },
          ...(product.category
            ? [{ name: product.category.name, href: `/category/${product.category.slug}` }]
            : []),
          { name: product.name },
        ]}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        {/* ---------- Left: image gallery (stacked; zero JS) ---------- */}
        <section aria-label="Product images" className="flex flex-col gap-4">
          <div className="relative aspect-square overflow-hidden rounded-2xl border bg-muted">
            {mainImage ? (
              <Image
                src={mainImage}
                alt={product.name}
                fill
                priority // the LCP element on this page
                sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw"
                className="object-contain p-6 md:p-10"
              />
            ) : (
              <ImagePlaceholder />
            )}
          </div>

          {moreImages.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {moreImages.map((src, i) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-2xl border bg-muted">
                  <Image
                    src={src}
                    alt={`${product.name}, image ${i + 2}`}
                    fill
                    sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, 50vw"
                    className="object-contain p-4 md:p-6"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ---------- Right: buy box. Sticks beside the gallery on desktop. ---------- */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
          <div>
            {product.category && (
              <Link
                href={`/category/${product.category.slug}`}
                className="text-sm font-medium text-primary hover:underline"
              >
                {product.category.name}
              </Link>
            )}
            <h1 className="mt-2 text-3xl leading-tight md:text-4xl">{product.name}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Price price={product.price} regularPrice={product.regular_price} size="lg" />
            <StockBadge status={product.stock_status} className="px-3 py-1.5 text-sm" />
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-soft">
            {/* Side by side from small tablets up; stacked on phones. */}
            <div className="grid gap-3 sm:grid-cols-2">
              <AddToCartButton productId={product.id} disabled={outOfStock} />
              <WhatsAppEnquiry site={site} productName={product.name} outOfStock={outOfStock} />
            </div>
            <p className="text-center text-sm text-muted-foreground">
              {outOfStock
                ? "Message us and we'll let you know as soon as it's available."
                : "Questions about this product? Message us and we'll help."}
            </p>
          </div>

          <MedicalDisclaimer />
        </div>
      </div>

      {/* ---------- Full-width, readable product information ---------- */}
      {product.description && (
        <section aria-labelledby="product-info" className="mt-12 max-w-3xl border-t pt-10 md:mt-16">
          <h2 id="product-info" className="text-xl md:text-2xl">
            Product information
          </h2>
          {/* Admin-entered plain text; line breaks are preserved. */}
          <div className="mt-4 whitespace-pre-line text-base leading-relaxed text-muted-foreground">
            {product.description}
          </div>
        </section>
      )}

      {related.length > 0 && product.category && (
        <section aria-labelledby="related-products" className="mt-12 border-t pt-10 md:mt-16">
          <div className="flex items-end justify-between gap-4">
            <h2 id="related-products" className="text-xl md:text-2xl">
              More in {product.category.name}
            </h2>
            <Link href={`/category/${product.category.slug}`} className="shrink-0 text-sm font-bold text-primary hover:underline">
              See all
            </Link>
          </div>
          <div className="mt-6">
            <ProductGrid products={related} priorityCount={0} />
          </div>
        </section>
      )}

      {/* Product-aware floating button; hides the layout's generic one on this page. */}
      <WhatsAppButton site={site} productName={product.name} />

      {/* Product rich results: price and availability shown directly in Google. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: summarise(product, site.name),
          image: product.image_urls,
          sku: product.id,
          url,
          ...(product.category && { category: product.category.name }),
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "GBP",
            price: product.price.toFixed(2),
            availability: outOfStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          },
        }}
      />
    </div>
  );
}

function MedicalDisclaimer() {
  return (
    <aside
      aria-labelledby="medical-disclaimer"
      className="flex gap-4 rounded-2xl border border-primary/10 bg-accent/60 p-5"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-soft">
        <ShieldCheck aria-hidden className="size-5" />
      </span>
      <div>
        <h2 id="medical-disclaimer" className="text-sm font-semibold">
          Medical disclaimer
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Always read the label. Consult your doctor or pharmacist if symptoms persist, or before use
          if you are pregnant, breastfeeding or taking other medicines.
        </p>
      </div>
    </aside>
  );
}
