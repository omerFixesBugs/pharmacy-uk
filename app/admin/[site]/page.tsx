import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FolderTree, Package, Settings } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { CategoryManager, type AdminCategory } from "@/components/admin/category-manager";
import { DeleteSiteButton } from "@/components/admin/delete-site-button";
import { DomainPanel } from "@/components/admin/domain-panel";
import { ProductManager, type AdminProduct } from "@/components/admin/product-manager";
import { SiteForm, type EditableSite } from "@/components/admin/site-form";
import { getAdmin } from "@/lib/supabase-server";
import { storeUrl, type AdminSite } from "@/lib/site";
import { cn } from "@/lib/utils";

type Tab = "products" | "categories" | "settings";
type Props = { params: Promise<{ site: string }>; searchParams: Promise<{ tab?: string }> };

const TABS: readonly Tab[] = ["products", "categories", "settings"];
const tabOf = (raw?: string): Tab => TABS.find((t) => t === raw) ?? "products";
const TITLES: Record<Tab, string> = { products: "Products", categories: "Categories", settings: "Settings" };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: TITLES[tabOf((await searchParams).tab)] };
}

const SITE_FIELDS =
  "id, name, domain, description, whatsapp_number, gphc_number, superintendent, registered_address, mhra_register_url, mhra_logo_url, google_site_verification";

export default async function SiteAdminPage({ params, searchParams }: Props) {
  // Second lock after middleware: the page itself refuses non-admins.
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const { site: siteId } = await params;
  const tab = tabOf((await searchParams).tab);

  // All small lists; the tab counts need products and categories either way.
  const [sites, products, categories] = await Promise.all([
    admin.supabase.from("sites").select(SITE_FIELDS).order("name").returns<EditableSite[]>(),
    admin.supabase
      .from("products")
      .select(
        `id, name, slug, category_id, price, regular_price, stock_status, image_urls,
         description, meta_title, meta_description, category:categories (name)`,
      )
      .eq("site", siteId)
      .order("name")
      .returns<AdminProduct[]>(),
    admin.supabase
      .from("categories")
      .select("id, name, slug, description, image_url, meta_title, meta_description, products(count)")
      .eq("site", siteId)
      .order("name"),
  ]);
  if (sites.error) throw new Error(`Admin sites: ${sites.error.message}`);
  if (products.error) throw new Error(`Admin products: ${products.error.message}`);
  if (categories.error) throw new Error(`Admin categories: ${categories.error.message}`);

  const row = sites.data.find((s) => s.id === siteId);
  if (!row) notFound();
  const site: AdminSite = { id: row.id, name: row.name, storeUrl: storeUrl(row.id, row.domain) };

  const categoryRows: AdminCategory[] = categories.data.map(({ products: count, ...c }) => ({
    ...c,
    product_count: (count as { count: number }[])[0]?.count ?? 0,
  }));

  const tabs = [
    { id: "products", icon: Package, count: products.data.length },
    { id: "categories", icon: FolderTree, count: categoryRows.length },
    { id: "settings", icon: Settings, count: null },
  ] as const;

  return (
    <>
      <AdminHeader sites={sites.data} current={site}>
        <nav aria-label="Website sections" className="container -mb-px flex gap-1 overflow-x-auto">
          {tabs.map(({ id, icon: Icon, count }) => (
            <Link
              key={id}
              href={id === "products" ? `/admin/${site.id}` : `/admin/${site.id}?tab=${id}`}
              aria-current={tab === id ? "page" : undefined}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors",
                tab === id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              <Icon aria-hidden className="size-4" />
              {TITLES[id]}
              {count !== null && (
                <span className="rounded-full bg-secondary px-2 py-0.5 text-xs tabular-nums text-muted-foreground">{count}</span>
              )}
            </Link>
          ))}
        </nav>
      </AdminHeader>

      <div className="container py-8 md:py-10">
        {tab === "categories" && <CategoryManager site={site} categories={categoryRows} />}
        {tab === "products" && <ProductManager site={site} products={products.data} categories={categoryRows} />}
        {tab === "settings" && (
          <div className="mx-auto grid max-w-3xl gap-6">
            <h1 className="text-2xl md:text-3xl">Website settings</h1>
            {row.domain && <DomainPanel domain={row.domain} />}
            <SiteForm key={row.id} site={row} />
            <DeleteSiteButton site={site} categoryCount={categoryRows.length} />
          </div>
        )}
      </div>
    </>
  );
}
