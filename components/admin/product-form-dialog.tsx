"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { createProduct, updateProduct } from "@/lib/actions/admin.actions";
import type { StockStatus } from "@/lib/actions/product.actions";
import { dialogClass, Field, ImageField, inputClass, runAction, useModal } from "@/components/admin/ui";

export type EditableProduct = {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  price: number;
  regular_price: number | null;
  stock_status: StockStatus;
  image_urls: string[];
  description: string | null;
  meta_title: string | null;
  meta_description: string | null;
};

/**
 * Add / Edit product modal. `product` = null means "add new".
 * It uses the native <dialog> (focus trap, Esc, backdrop), with no extra library.
 *
 * It submits via onSubmit rather than <form action>, because React resets
 * action forms even when the server returns an error. Here the typed values
 * survive a failed save.
 */
export function ProductFormDialog({
  site,
  open,
  product,
  categories,
  onClose,
  onSaved,
}: {
  site: string;
  open: boolean;
  product: EditableProduct | null;
  categories: { id: string; name: string }[];
  onClose: () => void;
  onSaved: (message: string, slug: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useModal(open, () => setError(null));
  const editing = product !== null;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await runAction(() => (editing ? updateProduct(product.id, formData) : createProduct(formData)));
      if (!result.ok) return setError(result.error);
      onSaved(editing ? "Changes saved." : "Product added.", result.slug);
      onClose();
    });
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose} // Esc key
      aria-labelledby="product-form-title"
      className={`${dialogClass} max-w-2xl p-0`}
    >
      {/* key: a fresh form each time it opens, so cancelled edits never linger. */}
      <form key={open ? (product?.id ?? "new") : "closed"} onSubmit={onSubmit} className="flex max-h-[85dvh] flex-col">
        <input type="hidden" name="site" value={site} />
        <header className="flex items-center justify-between border-b px-6 py-4">
          <h2 id="product-form-title" className="truncate text-lg">
            {editing ? `Edit ${product.name}` : "Add new product"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-primary"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>

        {/* Scroll on a div: Chrome won't shrink a <fieldset> inside a flex column. */}
        <div className="min-h-0 overflow-y-auto">
          <fieldset disabled={pending} className="grid gap-5 px-6 py-5 sm:grid-cols-2">
            <Field label="Product name" name="name" required maxLength={200} defaultValue={product?.name} className="sm:col-span-2" />
            <Field
              label="URL slug"
              name="slug"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={120}
              placeholder="paracetamol-500mg"
              defaultValue={product?.slug}
              hint={editing ? "Changing this changes the product's web address." : "Optional. Generated from the name if left blank."}
            />
            <label className="grid content-start gap-1.5 text-sm font-medium">
              Category
              <select name="category_id" required defaultValue={product?.category_id ?? ""} className={inputClass}>
                <option value="" disabled>
                  Choose a category
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <Field label="Price (£)" name="price" type="number" required min={0} step="0.01" inputMode="decimal" defaultValue={product?.price.toFixed(2)} />
            <Field
              label="Was price (£)"
              name="regular_price"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              defaultValue={product?.regular_price?.toFixed(2)}
              hint="Optional. Only for sale items."
            />
            <label className="grid content-start gap-1.5 text-sm font-medium">
              Stock status
              <select name="stock_status" defaultValue={product?.stock_status ?? "In Stock"} className={inputClass}>
                <option>In Stock</option>
                <option>Out of Stock</option>
              </select>
            </label>
            <ImageField site={site} label="Main image" name="image_url" folder="products" defaultValue={product?.image_urls[0]} className="sm:col-span-2" />
            <label className="grid content-start gap-1.5 text-sm font-medium sm:col-span-2">
              Description
              <textarea name="description" rows={4} defaultValue={product?.description ?? ""} className={`${inputClass} h-auto py-2.5`} />
            </label>
            <Field label="SEO title" name="meta_title" maxLength={70} defaultValue={product?.meta_title ?? ""} hint="Up to 70 characters." className="sm:col-span-2" />
            <Field
              label="SEO description"
              name="meta_description"
              maxLength={160}
              defaultValue={product?.meta_description ?? ""}
              hint="Up to 160 characters."
              className="sm:col-span-2"
            />
          </fieldset>
        </div>

        <footer className="flex flex-col-reverse gap-3 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-end">
          {error && (
            <p role="alert" className="text-sm text-destructive sm:mr-auto">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className="h-11 rounded-xl border px-5 text-sm font-semibold hover:bg-accent">
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {pending ? "Saving…" : editing ? "Save changes" : "Save product"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
