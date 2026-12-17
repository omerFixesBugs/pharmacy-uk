"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteProduct } from "@/lib/actions/admin.actions";
import { formatGBP } from "@/lib/utils";
import { ProductFormDialog, type EditableProduct } from "@/components/admin/product-form-dialog";
import { StockToggle } from "@/components/admin/stock-toggle";
import { ConfirmDeleteDialog, StoreLink, SuccessNotice } from "@/components/admin/ui";
import type { AdminSite } from "@/lib/site";

export type AdminProduct = EditableProduct & { category: { name: string } | null };
type Category = { id: string; name: string };

/**
 * Products table with Add / Edit / Delete. One shared form dialog and one
 * confirm dialog serve every row, rather than a dialog per row.
 * After each save, the Server Action revalidates and the table re-renders
 * with fresh server data.
 */
export function ProductManager({ site, products, categories }: { site: AdminSite; products: AdminProduct[]; categories: Category[] }) {
  const [form, setForm] = useState<{ open: boolean; product: EditableProduct | null }>({ open: false, product: null });
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);
  const [notice, setNotice] = useState<{ message: string; slug?: string } | null>(null);

  const outOfStock = products.filter((p) => p.stock_status === "Out of Stock").length;

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl">Products</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {products.length} {products.length === 1 ? "product" : "products"} · {outOfStock} out of stock.
            Changes appear on the store within a few seconds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm({ open: true, product: null })}
          disabled={categories.length === 0}
          title={categories.length === 0 ? "Add a category first" : undefined}
          className="inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition-colors duration-200 ease-smooth hover:bg-primary/90 disabled:opacity-50 sm:self-auto"
        >
          <Plus aria-hidden className="size-4" />
          Add New Product
        </button>
      </div>

      <SuccessNotice>
        {notice && (
          <>
            {notice.message}
            {notice.slug && site.storeUrl && (
              <StoreLink site={site} path={`/product/${notice.slug}`} className="underline underline-offset-2">
                View on store
              </StoreLink>
            )}
          </>
        )}
      </SuccessNotice>

      <div className="relative mt-6 overflow-x-auto rounded-2xl border bg-background shadow-soft">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b bg-secondary/50 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Product</th>
              <th scope="col" className="px-5 py-3 font-semibold">Category</th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">Price</th>
              <th scope="col" className="px-5 py-3 font-semibold">Stock</th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.map((p) => (
              <tr key={p.id} className="transition-colors hover:bg-secondary/30">
                <td className="px-5 py-3.5">
                  <StoreLink site={site} path={`/product/${p.slug}`} className="font-semibold text-foreground hover:text-primary">
                    {p.name}
                  </StoreLink>
                  <div className="text-xs text-muted-foreground">/{p.slug}</div>
                </td>
                <td className="px-5 py-3.5 text-muted-foreground">{p.category?.name ?? "—"}</td>
                <td className="px-5 py-3.5 text-right font-medium tabular-nums">{formatGBP(p.price)}</td>
                <td className="px-5 py-3.5">
                  {/* key: re-sync the switch after an edit changes the status. */}
                  <StockToggle key={p.stock_status} productId={p.id} productName={p.name} status={p.stock_status} />
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setForm({ open: true, product: p })}
                      aria-label={`Edit ${p.name}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
                    >
                      <Pencil aria-hidden className="size-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(p)}
                      aria-label={`Delete ${p.name}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-medium text-destructive/80 transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 aria-hidden className="size-3.5" /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                  {categories.length === 0
                    ? "Create a category first (Categories tab), then add products to it."
                    : "No products yet. Use “Add New Product” to create the first one."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ProductFormDialog
        site={site.id}
        open={form.open}
        product={form.product}
        categories={categories}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSaved={(message, slug) => setNotice({ message, slug })}
      />

      <ConfirmDeleteDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? "product"}?`}
        confirmLabel="Delete product"
        onConfirm={() => deleteProduct(deleting?.id)}
        onClose={() => setDeleting(null)}
        onDeleted={() => setNotice({ message: `${deleting?.name ?? "Product"} was deleted.` })}
      >
        <p>This permanently removes the product from the store. It can&apos;t be undone.</p>
        <p>To hide it for now, mark it Out of Stock instead.</p>
      </ConfirmDeleteDialog>
    </>
  );
}
