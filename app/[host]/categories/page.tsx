import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CategoryCard } from "@/components/category-card";
import { getCategories } from "@/lib/actions/product.actions";
import { requireSite } from "@/lib/site";

type Props = { params: Promise<{ host: string }> };

// ISR: served from cache, refreshed at most every 60s.
export const revalidate = 60;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await requireSite(params);
  const categories = await getCategories(site.id);
  const examples = categories.slice(0, 4).map((c) => c.name).join(", ");
  const description = `Browse ${categories.length} health ${categories.length === 1 ? "category" : "categories"}${
    examples ? `, including ${examples}` : ""
  }. Genuine medicines and healthcare essentials from ${site.name}.`;

  return {
    title: "Shop by category",
    description,
    alternates: { canonical: "/categories" },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_GB",
      url: "/categories",
      title: `Shop by category | ${site.name}`,
      description,
    },
  };
}

export default async function CategoriesPage({ params }: Props) {
  const site = await requireSite(params);
  const categories = await getCategories(site.id);

  return (
    <div className="container py-8 md:py-12">
      <Breadcrumbs siteUrl={site.url} items={[{ name: "Home", href: "/" }, { name: "Categories" }]} />

      <header className="mt-6 max-w-2xl">
        <h1 className="text-3xl md:text-4xl">Shop by category</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground md:text-lg">
          Everyday medicines and health essentials, organised so you can find the right product quickly.
        </p>
      </header>

      {categories.length > 0 ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {categories.map((category) => (
            <li key={category.id}>
              <CategoryCard category={category} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10 rounded-2xl border border-dashed bg-muted px-6 py-16 text-center text-muted-foreground">
          Categories are coming soon.
        </p>
      )}
    </div>
  );
}
