import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Globe, Plus, TriangleAlert } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { getAdmin } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Websites" };

type SiteCard = {
  id: string;
  name: string;
  domain: string | null;
  whatsapp_number: string;
  gphc_number: string | null;
  mhra_register_url: string | null;
  products: { count: number }[];
  categories: { count: number }[];
};

/** Dashboard home: every website, with what still needs doing before it can sell. */
export default async function AdminHomePage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const { data: sites, error } = await admin.supabase
    .from("sites")
    .select("id, name, domain, whatsapp_number, gphc_number, mhra_register_url, products(count), categories(count)")
    .order("name")
    .returns<SiteCard[]>();
  if (error) throw new Error(`Admin sites: ${error.message}`);

  return (
    <>
      <AdminHeader sites={sites} />
      <div className="container py-8 md:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl">Websites</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {sites.length} {sites.length === 1 ? "website" : "websites"}. Choose one to manage its products, categories and
              settings.
            </p>
          </div>
          <Link
            href="/admin/new"
            className="inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 sm:self-auto"
          >
            <Plus aria-hidden className="size-4" /> Add website
          </Link>
        </div>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sites.map((s) => {
            const todo = [
              !s.domain && "domain",
              !s.whatsapp_number && "WhatsApp number",
              !(s.gphc_number && s.mhra_register_url) && "regulatory details",
            ].filter(Boolean);
            return (
              <li key={s.id}>
                <Link
                  href={`/admin/${s.id}`}
                  className="group flex h-full flex-col rounded-2xl border bg-background p-5 shadow-soft transition-colors hover:border-primary/30"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-display text-lg font-bold">{s.name}</span>
                    <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Globe aria-hidden className="size-3.5" />
                    {s.domain ?? "No domain yet"}
                  </span>
                  <span className="mt-4 text-sm tabular-nums">
                    {s.products[0]?.count ?? 0} products · {s.categories[0]?.count ?? 0} categories
                  </span>
                  {todo.length > 0 && (
                    <span className="mt-3 flex items-start gap-1.5 text-xs text-amber-800">
                      <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
                      Missing: {todo.join(", ")}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
