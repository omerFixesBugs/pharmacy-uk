import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, PackageCheck, ShieldCheck } from "lucide-react";
import { CategoryCard } from "@/components/category-card";
import { ProductGrid } from "@/components/product-grid";
import { WhatsAppIcon } from "@/components/whatsapp-button";
import { getCategories, getPopularProducts, type ProductSummary } from "@/lib/actions/product.actions";
import { requireSite, type Site } from "@/lib/site";
import { formatGBP } from "@/lib/utils";
import { enquiryText, whatsappHref } from "@/lib/whatsapp";

// ISR: the homepage is served from cache and refreshed at most every 60s.
export const revalidate = 60;

// Title/description come from the root layout defaults; only the canonical is page-specific.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage({ params }: { params: Promise<{ host: string }> }) {
  const site = await requireSite(params);
  const [categories, popular] = await Promise.all([getCategories(site.id), getPopularProducts(site.id, 8)]);
  // Feature categories that actually have products, the fullest first.
  const featured = categories
    .filter((c) => c.product_count > 0)
    .sort((a, b) => b.product_count - a.product_count)
    .slice(0, 6);

  return (
    <>
      <Hero site={site} product={popular[0]} />
      <HowItWorks />

      {featured.length > 0 && (
        <section aria-labelledby="featured-categories" className="container py-14 md:py-20">
          <SectionHeader id="featured-categories" title="Shop by need" href="/categories" linkLabel="All categories" />
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {featured.map((category) => (
              <li key={category.id}>
                <CategoryCard category={category} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {popular.length > 0 && (
        <section aria-labelledby="popular-products" className="border-t bg-muted">
          <div className="container py-14 md:py-20">
            <SectionHeader id="popular-products" title="Popular right now" href="/categories" linkLabel="Shop all" />
            <div className="mt-8">
              {/* Below the fold: no image preloading, so the hero stays the LCP. */}
              <ProductGrid products={popular} priorityCount={0} />
            </div>
          </div>
        </section>
      )}

      <TrustBand gphcNumber={site.compliance.gphcNumber} />
    </>
  );
}

function Hero({ site, product }: { site: Site; product?: ProductSummary }) {
  return (
    <section className="relative overflow-hidden border-b">
      <div className="container grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
        <div>
          <h1 className="text-[2.5rem] font-extrabold leading-[1.04] sm:text-6xl lg:text-[4.25rem]">
            Your pharmacy, a message away.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl">
            Choose your medicines, send the order on WhatsApp, and our pharmacist checks it before it&apos;s
            packed and posted. No account, no app.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/categories"
              className="inline-flex h-[3.25rem] items-center justify-center gap-2 rounded-xl bg-primary px-7 text-base font-bold text-primary-foreground shadow-soft transition-colors duration-200 ease-smooth hover:bg-primary/90"
            >
              Browse medicines
            </Link>
            {site.whatsappNumber && (
              <a
                href={whatsappHref(site, enquiryText(site))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[3.25rem] items-center justify-center gap-2.5 rounded-xl border-2 border-primary/15 bg-background px-7 text-base font-bold text-foreground transition-colors duration-200 ease-smooth hover:border-primary/40 hover:bg-accent"
              >
                <WhatsAppIcon className="size-5 text-[#1da851]" />
                Ask a pharmacist
                <span className="sr-only">(opens WhatsApp in a new tab)</span>
              </a>
            )}
          </div>
        </div>

        <DispensingLabel siteName={site.name} product={product} />
      </div>
    </section>
  );
}

/**
 * The hero's signature element: a pharmacy dispensing label, printed with a
 * real product from the catalogue. Pure HTML/CSS (no image request), so it
 * never competes with the LCP and costs no JS.
 */
function DispensingLabel({ siteName, product }: { siteName: string; product?: ProductSummary }) {
  const label = (
    <div
      className="relative rounded-md bg-white px-6 pb-6 pt-8 text-foreground shadow-lifted ring-1 ring-black/5 motion-safe:animate-[label-settle_900ms_cubic-bezier(0.22,1,0.36,1)_200ms_both] sm:px-8"
      style={{ transform: "rotate(-2deg)" }}
    >
      {/* Punched holes along the top edge, in the panel's colour. */}
      <span
        aria-hidden
        className="absolute inset-x-3 top-2.5 h-2 bg-[radial-gradient(circle,hsl(var(--accent))_3px,transparent_3.5px)] bg-[length:14px_8px] bg-repeat-x"
      />
      <div className="flex items-center justify-between gap-4 border-b-2 border-foreground pb-3">
        <p className="font-display text-sm font-bold">{siteName}</p>
        <CrossMark className="size-6 text-primary" />
      </div>

      <p className="mt-4 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
        {product?.name ?? "Your medicines"}
      </p>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-b border-dashed border-foreground/30 pb-4 text-sm">
        {product ? (
          <>
            <dt className="text-muted-foreground">Price</dt>
            <dd className="font-display font-bold">{formatGBP(product.price)}</dd>
            <dt className="text-muted-foreground">Stock</dt>
            <dd className="font-bold">{product.stock_status}</dd>
          </>
        ) : (
          <>
            <dt className="text-muted-foreground">Ordered</dt>
            <dd className="font-bold">On WhatsApp</dd>
          </>
        )}
        <dt className="text-muted-foreground">Delivery</dt>
        <dd className="font-bold">Discreet, tracked UK post</dd>
      </dl>

      <p className="mt-4 max-w-[26ch] text-sm leading-relaxed">
        Checked by our pharmacist before dispatch. Keep out of the sight and reach of children.
      </p>

      {/* Rubber stamp */}
      <span
        aria-hidden
        className="absolute -bottom-5 right-5 flex size-24 rotate-12 flex-col items-center justify-center rounded-full border-[3px] border-primary/80 bg-white/90 text-center font-display text-[0.7rem] font-extrabold leading-tight text-primary/90 sm:right-7"
      >
        <Check className="mb-0.5 size-5" strokeWidth={3} />
        Pharmacist
        <br />
        checked
      </span>
    </div>
  );

  return (
    <div className="relative mx-auto w-full max-w-md lg:mr-0">
      {/* Mint panel with an oversized pharmacy cross behind the label. */}
      <div aria-hidden className="absolute -inset-6 -z-10 overflow-hidden rounded-[2rem] bg-accent sm:-inset-10">
        <CrossMark className="absolute -right-10 -top-10 size-64 text-primary/[0.07]" />
      </div>
      {product ? (
        <Link href={`/product/${product.slug}`} className="block rounded-md" aria-label={`View ${product.name}`}>
          {label}
        </Link>
      ) : (
        label
      )}
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { title: "Add to your basket", body: "Browse by need or search by name. Stock is shown live on every product." },
    { title: "Send it on WhatsApp", body: "Your basket becomes a ready-written message. Tap send, no account needed." },
    { title: "Pharmacist checks, we post", body: "We confirm your order, total and delivery in the chat, then dispatch discreetly." },
  ];
  return (
    <section aria-labelledby="how-it-works" className="border-b bg-muted">
      <div className="container py-14 md:py-16">
        <h2 id="how-it-works" className="text-2xl md:text-3xl">
          How ordering works
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-extrabold text-primary-foreground"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg">{step.title}</h3>
                <p className="mt-1.5 leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Real, checkable trust signals. The GPhC line only appears once it's configured. */
function TrustBand({ gphcNumber }: { gphcNumber: string | null }) {
  const points = [
    { icon: BadgeCheck, title: "Genuine UK medicines", body: "Sourced from licensed UK wholesalers only." },
    { icon: PackageCheck, title: "Discreet packaging", body: "Plain, sealed parcels with no product names outside." },
    {
      icon: ShieldCheck,
      title: gphcNumber ? `GPhC registered ${gphcNumber}` : "Pharmacist-led",
      body: gphcNumber
        ? "Check us on the General Pharmaceutical Council register."
        : "Every order is reviewed by a qualified pharmacist.",
    },
  ];
  return (
    <section aria-label="Why order from us" className="border-t">
      <ul className="container grid gap-8 py-12 sm:grid-cols-3 md:py-14">
        {points.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-4">
            <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-primary" />
            <div>
              <p className="font-bold">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SectionHeader({ id, title, href, linkLabel }: { id: string; title: string; href: string; linkLabel: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 id={id} className="text-2xl md:text-3xl">
        {title}
      </h2>
      <Link href={href} className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-primary hover:underline">
        {linkLabel}
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 ease-smooth group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

function CrossMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M9.5 3h5a1 1 0 0 1 1 1v4.5H20a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-4.5V20a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-4.5H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h4.5V4a1 1 0 0 1 1-1Z" />
    </svg>
  );
}
