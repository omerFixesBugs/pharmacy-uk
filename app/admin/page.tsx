import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, FolderTree, LogOut, Package } from "lucide-react";
import { CategoryManager, type AdminCategory } from "@/components/admin/category-manager";
import { ProductManager, type AdminProduct } from "@/components/admin/product-manager";
import { signOut } from "@/lib/actions/admin.actions";
import { getAdmin } from "@/lib/supabase-server";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type Tab = "products" | "categories";
type Props = { searchParams: Promise<{ tab?: string }> };

const tabOf = (raw?: string): Tab => (raw === "categories" ? "categories" : "products");

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: tabOf((await searchParams).tab) === "categories" ? "Categories" : "Products" };
}

export default async function AdminPage({ searchParams }: Props) {
  // Second lock after middleware: the page itself refuses non-admins.
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const tab = tabOf((await searchParams).tab);

  // Both lists are small and both tab counts need them, so fetch together.
  const [products, categories] = await Promise.all([
    admin.supabase
      .from("products")
      .select(
        `id, name, slug, category_id, price, regular_price, stock_status, image_urls,
         description, meta_title, meta_description, category:categories (name)`,
      )
      .eq("site", site.id)
      .order("name")
      .returns<AdminProduct[]>(),
    admin.supabase
      .from("categories")
      .select("id, name, slug, description, image_url, meta_title, meta_description, products(count)")
      .eq("site", site.id)
      .order("name"),
  ]);
  if (products.error) throw new Error(`Admin products: ${products.error.message}`);
  if (categories.error) throw new Error(`Admin categories: ${categories.error.message}`);

  const categoryRows: AdminCategory[] = categories.data.map(({ products: count, ...c }) => ({
    ...c,
    product_count: (count as { count: number }[])[0]?.count ?? 0,
  }));

  const tabs = [
    { id: "products", label: "Products", icon: Package, count: products.data.length },
    { id: "categories", label: "Categories", icon: FolderTree, count: categoryRows.length },
  ] as const;

  return (
    <>
      <header className="border-b bg-background">
        <div className="container flex h-16 items-center gap-4">
          <span className="font-bold tracking-tight text-primary">{site.name}</span>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-primary">Admin</span>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/"
              target="_blank"
              className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-primary sm:inline-flex"
            >
              View store <ExternalLink aria-hidden className="size-3.5" />
            </Link>
            <form action={signOut}>
              <button className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-primary">
                <LogOut aria-hidden className="size-4" /> Sign out
              </button>
            </form>
          </div>
        </div>
        <nav aria-label="Admin sections" className="container -mb-px flex gap-1">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <Link
              key={id}
              href={id === "products" ? "/admin" : `/admin?tab=${id}`}
              aria-current={tab === id ? "page" : undefined}
              className={cn(
                "inline-flex h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors",
                tab === id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              <Icon aria-hidden className="size-4" />
              {label}
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs tabular-nums text-muted-foreground">{count}</span>
            </Link>
          ))}
        </nav>
      </header>

      <div className="container py-8 md:py-10">
        {tab === "categories" ? (
          <CategoryManager categories={categoryRows} />
        ) : (
          <ProductManager products={products.data} categories={categoryRows} />
        )}
      </div>
    </>
  );
}
