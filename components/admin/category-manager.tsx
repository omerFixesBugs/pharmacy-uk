"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { createCategory, deleteCategory, updateCategory } from "@/lib/actions/admin.actions";
import { ConfirmDeleteDialog, dialogClass, Field, ImageField, inputClass, runAction, StoreLink, SuccessNotice, useModal } from "@/components/admin/ui";
import type { AdminSite } from "@/lib/site";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  product_count: number;
};

/** Categories table with Add / Edit / Delete, same patterns as ProductManager. */
export function CategoryManager({ site, categories }: { site: AdminSite; categories: AdminCategory[] }) {
  const [form, setForm] = useState<{ open: boolean; category: AdminCategory | null }>({ open: false, category: null });
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [notice, setNotice] = useState<{ message: string; slug?: string } | null>(null);

  const empty = categories.filter((c) => c.product_count === 0).length;
  const inUse = deleting?.product_count ?? 0;

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl">Categories</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {categories.length} {categories.length === 1 ? "category" : "categories"} · {empty} empty (hidden from
            search engines until they have products).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm({ open: true, category: null })}
          className="inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition-colors duration-200 ease-smooth hover:bg-primary/90 sm:self-auto"
        >
          <Plus aria-hidden className="size-4" />
          Add New Category
        </button>
      </div>

      <SuccessNotice>
        {notice && (
          <>
            {notice.message}
            {notice.slug && site.storeUrl && (
              <StoreLink site={site} path={`/category/${notice.slug}`} className="underline underline-offset-2">
                View on store
              </StoreLink>
            )}
          </>
        )}
      </SuccessNotice>

      <div className="relative mt-6 overflow-x-auto rounded-2xl border bg-background shadow-soft">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b bg-secondary/50 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-3 font-semibold">Category</th>
              <th scope="col" className="px-5 py-3 font-semibold">Description</th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">Products</th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {categories.map((c) => (
              <tr key={c.id} className="transition-colors hover:bg-secondary/30">
                <td className="px-5 py-3.5">
                  <StoreLink site={site} path={`/category/${c.slug}`} className="font-semibold text-foreground hover:text-primary">
                    {c.name}
                  </StoreLink>
                  <div className="text-xs text-muted-foreground">/{c.slug}</div>
                </td>
                <td className="max-w-xs px-5 py-3.5 text-muted-foreground">
                  <span className="line-clamp-2">{c.description ?? "—"}</span>
                </td>
                <td className="px-5 py-3.5 text-right font-medium tabular-nums">
                  {c.product_count === 0 ? (
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Empty</span>
                  ) : (
                    c.product_count
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setForm({ open: true, category: c })}
                      aria-label={`Edit ${c.name}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
                    >
                      <Pencil aria-hidden className="size-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(c)}
                      aria-label={`Delete ${c.name}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-medium text-destructive/80 transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 aria-hidden className="size-3.5" /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">
                  No categories yet. Use “Add New Category” to create the first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <CategoryFormDialog
        site={site.id}
        open={form.open}
        category={form.category}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSaved={(message, slug) => setNotice({ message, slug })}
      />

      <ConfirmDeleteDialog
        open={deleting !== null}
        title={inUse ? `${deleting?.name} still has products` : `Delete ${deleting?.name ?? "category"}?`}
        confirmLabel="Delete category"
        blocked={inUse > 0}
        onConfirm={() => deleteCategory(deleting?.id)}
        onClose={() => setDeleting(null)}
        onDeleted={() => setNotice({ message: `${deleting?.name ?? "Category"} was deleted.` })}
      >
        {inUse ? (
          <p>
            {inUse} {inUse === 1 ? "product is" : "products are"} filed under this category. Move{" "}
            {inUse === 1 ? "it" : "them"} to another category (Products tab → Edit) or delete {inUse === 1 ? "it" : "them"},
            then try again. This stops products from losing their place on the store.
          </p>
        ) : (
          <p>This permanently removes the category page from the store. It can&apos;t be undone.</p>
        )}
      </ConfirmDeleteDialog>
    </>
  );
}

function CategoryFormDialog({
  site,
  open,
  category,
  onClose,
  onSaved,
}: {
  site: string;
  open: boolean;
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: (message: string, slug: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const ref = useModal(open, () => setError(null));
  const editing = category !== null;

  // onSubmit (not <form action>) so typed values survive a failed save.
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await runAction(() => (editing ? updateCategory(category.id, formData) : createCategory(formData)));
      if (!result.ok) return setError(result.error);
      onSaved(editing ? "Changes saved." : "Category added.", result.slug);
      onClose();
    });
  }

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="category-form-title" className={`${dialogClass} max-w-2xl p-0`}>
      <form key={open ? (category?.id ?? "new") : "closed"} onSubmit={onSubmit} className="flex max-h-[85dvh] flex-col">
        <input type="hidden" name="site" value={site} />
        <header className="flex items-center justify-between border-b px-6 py-4">
          <h2 id="category-form-title" className="truncate text-lg">
            {editing ? `Edit ${category.name}` : "Add new category"}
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

        <div className="min-h-0 overflow-y-auto">
          <fieldset disabled={pending} className="grid gap-5 px-6 py-5 sm:grid-cols-2">
            <Field label="Category name" name="name" required maxLength={120} defaultValue={category?.name} placeholder="Pain Relief" />
            <Field
              label="URL slug"
              name="slug"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={120}
              placeholder="pain-relief"
              defaultValue={category?.slug}
              hint={editing ? "Changing this changes the category's web address." : "Optional. Generated from the name."}
            />
            <ImageField site={site} label="Category image" name="image_url" folder="categories" defaultValue={category?.image_url} className="sm:col-span-2" />
            <label className="grid content-start gap-1.5 text-sm font-medium sm:col-span-2">
              Description
              <textarea name="description" rows={3} defaultValue={category?.description ?? ""} className={`${inputClass} h-auto py-2.5`} />
              <span className="text-xs font-normal text-muted-foreground">Shown at the top of the category page.</span>
            </label>
            <Field label="SEO title" name="meta_title" maxLength={70} defaultValue={category?.meta_title ?? ""} hint="Up to 70 characters." className="sm:col-span-2" />
            <Field
              label="SEO description"
              name="meta_description"
              maxLength={160}
              defaultValue={category?.meta_description ?? ""}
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
            {pending ? "Saving…" : editing ? "Save changes" : "Save category"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
