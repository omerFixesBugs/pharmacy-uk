"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAdmin, isAdmin } from "@/lib/supabase-server";
import type { StockStatus } from "@/lib/actions/product.actions";
import { site } from "@/lib/site";

/*
 * Admin mutations. "use server" makes each export a public POST endpoint, so
 * every function validates its input and re-checks the caller itself. It never
 * trusts that middleware or the UI already did.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES: readonly StockStatus[] = ["In Stock", "Out of Stock"];

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function setStockStatus(productId: unknown, status: unknown): Promise<ActionResult> {
  if (typeof productId !== "string" || !UUID.test(productId)) return { ok: false, error: "Invalid product." };
  if (!STATUSES.includes(status as StockStatus)) return { ok: false, error: "Invalid stock status." };

  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  // Runs as the admin user, so RLS (is_admin) checks the write a third time.
  const { data, error } = await admin.supabase
    .from("products")
    .update({ stock_status: status })
    .eq("id", productId)
    .eq("site", site.id)
    .select("id");

  if (error) return { ok: false, error: "Could not update stock. Please try again." };
  // RLS-blocked or missing rows update nothing and return no error.
  if (!data?.length) return { ok: false, error: "Product not found or not allowed." };

  // ponytail: refreshes every cached page. Fine for a small catalogue;
  // revalidate only the product, its category and home if it gets large.
  revalidatePath("/", "layout");
  return { ok: true };
}

export type CreateProductResult = { ok: true; slug: string } | { ok: false; error: string };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

/** Parses "4.99" to 4.99. Returns null for blank, NaN for anything invalid. */
function money(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  return /^\d{1,7}(\.\d{1,2})?$/.test(s) ? Number(s) : NaN;
}

type ProductRow = {
  name: string;
  slug: string;
  category_id: string;
  price: number;
  regular_price: number | null;
  stock_status: StockStatus;
  description: string | null;
  meta_title: string | null;
  meta_description: string | null;
};

/**
 * Validates the admin product form (shared by create and update). Every rule
 * mirrors a check constraint in supabase/schema.sql. The database would reject
 * bad data anyway, but these checks give the admin a readable message.
 */
function parseProductForm(
  formData: FormData,
): { ok: true; row: ProductRow; imageUrl: string } | { ok: false; error: string } {
  if (!(formData instanceof FormData)) return { ok: false, error: "Invalid form." };
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const optional = (key: string) => text(key) || null;

  const name = text("name");
  const slug = text("slug") || slugify(name);
  const categoryId = text("category_id");
  const status = text("stock_status");
  const price = money(formData.get("price"));
  const regularPrice = money(formData.get("regular_price"));
  const imageUrl = text("image_url");
  const metaTitle = optional("meta_title");
  const metaDescription = optional("meta_description");

  if (!name || name.length > 200) return { ok: false, error: "Enter a product name (up to 200 characters)." };
  if (!SLUG.test(slug)) return { ok: false, error: "The URL slug can only use lowercase letters, numbers and single hyphens." };
  if (!UUID.test(categoryId)) return { ok: false, error: "Choose a category." };
  if (!STATUSES.includes(status as StockStatus)) return { ok: false, error: "Choose a stock status." };
  if (price === null || Number.isNaN(price)) return { ok: false, error: "Enter a valid price, e.g. 4.99." };
  if (Number.isNaN(regularPrice) || (regularPrice !== null && regularPrice < price))
    return { ok: false, error: "The 'was' price must be a valid amount, at least the current price." };
  if (metaTitle && metaTitle.length > 70) return { ok: false, error: "SEO title must be 70 characters or fewer." };
  if (metaDescription && metaDescription.length > 160)
    return { ok: false, error: "SEO description must be 160 characters or fewer." };
  if (imageUrl && !isAllowedImageUrl(imageUrl))
    return { ok: false, error: "Image URL must be an https link from your Supabase Storage (…supabase.co)." };

  return {
    ok: true,
    imageUrl,
    row: {
      name,
      slug,
      category_id: categoryId,
      price,
      regular_price: regularPrice,
      stock_status: status as StockStatus,
      description: optional("description"),
      meta_title: metaTitle,
      meta_description: metaDescription,
    },
  };
}

/** Readable messages for the database errors an admin can actually cause. */
function saveError(code: string | undefined, slug: string): CreateProductResult {
  if (code === "23505") return { ok: false, error: `The URL slug "${slug}" is already used by another product.` };
  if (code === "23503") return { ok: false, error: "That category no longer exists. Reload and try again." };
  return { ok: false, error: "Could not save the product. Please try again." };
}

export async function createProduct(formData: FormData): Promise<CreateProductResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  const parsed = parseProductForm(formData);
  if (!parsed.ok) return parsed;
  const { row, imageUrl } = parsed;

  const { error } = await admin.supabase
    .from("products")
    .insert({ ...row, site: site.id, image_urls: imageUrl ? [imageUrl] : [] });
  if (error) return saveError(error.code, row.slug);

  revalidatePath("/", "layout"); // new product shows on home, category, search right away
  return { ok: true, slug: row.slug };
}

export async function updateProduct(id: unknown, formData: FormData): Promise<CreateProductResult> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: "Invalid product." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  const parsed = parseProductForm(formData);
  if (!parsed.ok) return parsed;
  const { row, imageUrl } = parsed;

  // The form edits the main image only. Keep any extra gallery images
  // already stored, so an edit never silently deletes them.
  const { data: current } = await admin.supabase.from("products").select("image_urls").eq("id", id).eq("site", site.id).maybeSingle();
  if (!current) return { ok: false, error: "This product no longer exists. Reload the page." };
  const rest = (current.image_urls as string[]).slice(1);

  const { data, error } = await admin.supabase
    .from("products")
    .update({ ...row, image_urls: imageUrl ? [imageUrl, ...rest] : rest })
    .eq("id", id).eq("site", site.id)
    .select("id");
  if (error) return saveError(error.code, row.slug);
  if (!data?.length) return { ok: false, error: "Product not found or not allowed." };

  revalidatePath("/", "layout");
  return { ok: true, slug: row.slug };
}

export async function deleteProduct(id: unknown): Promise<ActionResult> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: "Invalid product." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  const { data, error } = await admin.supabase.from("products").delete().eq("id", id).eq("site", site.id).select("id");
  if (error) return { ok: false, error: "Could not delete the product. Please try again." };
  // RLS-blocked or already-deleted rows return no error and no data.
  if (!data?.length) return { ok: false, error: "Product not found or already deleted." };

  // Shoppers with it in their cart see it pruned on the cart page.
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Image upload (Supabase Storage bucket "images", see supabase/schema.sql)
// ---------------------------------------------------------------------------

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Uploads one image and returns its public URL. The name is random, so an
 * upload never overwrites another image and file names can't inject paths.
 * Storage re-checks type, size and admin rights (bucket limits + RLS).
 */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  const file = formData instanceof FormData ? formData.get("file") : null;
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image to upload." };
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return { ok: false, error: "Use a JPG, PNG, WebP or AVIF image." };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "Images must be 4 MB or smaller." };

  const folder = formData.get("folder") === "categories" ? "categories" : "products";
  const path = `${site.id}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await admin.supabase.storage
    .from("images")
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) return { ok: false, error: "Upload failed. Check the image bucket is set up, then try again." };

  return { ok: true, url: admin.supabase.storage.from("images").getPublicUrl(path).data.publicUrl };
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

type CategoryRow = {
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
};

/** Mirrors the categories check constraints in supabase/schema.sql. */
function parseCategoryForm(formData: FormData): { ok: true; row: CategoryRow } | { ok: false; error: string } {
  if (!(formData instanceof FormData)) return { ok: false, error: "Invalid form." };
  const text = (key: string) => String(formData.get(key) ?? "").trim();

  const name = text("name");
  const slug = text("slug") || slugify(name);
  const imageUrl = text("image_url") || null;
  const metaTitle = text("meta_title") || null;
  const metaDescription = text("meta_description") || null;

  if (!name || name.length > 120) return { ok: false, error: "Enter a category name (up to 120 characters)." };
  if (!SLUG.test(slug)) return { ok: false, error: "The URL slug can only use lowercase letters, numbers and single hyphens." };
  if (metaTitle && metaTitle.length > 70) return { ok: false, error: "SEO title must be 70 characters or fewer." };
  if (metaDescription && metaDescription.length > 160)
    return { ok: false, error: "SEO description must be 160 characters or fewer." };
  if (imageUrl && !isAllowedImageUrl(imageUrl))
    return { ok: false, error: "Image URL must be an https link from your Supabase Storage (…supabase.co)." };

  return {
    ok: true,
    row: { name, slug, description: text("description") || null, image_url: imageUrl, meta_title: metaTitle, meta_description: metaDescription },
  };
}

function categorySaveError(code: string | undefined, slug: string): CreateProductResult {
  if (code === "23505") return { ok: false, error: `The URL slug "${slug}" is already used by another category.` };
  return { ok: false, error: "Could not save the category. Please try again." };
}

export async function createCategory(formData: FormData): Promise<CreateProductResult> {
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  const parsed = parseCategoryForm(formData);
  if (!parsed.ok) return parsed;

  const { error } = await admin.supabase.from("categories").insert({ ...parsed.row, site: site.id });
  if (error) return categorySaveError(error.code, parsed.row.slug);

  revalidatePath("/", "layout");
  return { ok: true, slug: parsed.row.slug };
}

export async function updateCategory(id: unknown, formData: FormData): Promise<CreateProductResult> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: "Invalid category." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  const parsed = parseCategoryForm(formData);
  if (!parsed.ok) return parsed;

  const { data, error } = await admin.supabase.from("categories").update(parsed.row).eq("id", id).eq("site", site.id).select("id");
  if (error) return categorySaveError(error.code, parsed.row.slug);
  if (!data?.length) return { ok: false, error: "Category not found or not allowed." };

  revalidatePath("/", "layout");
  return { ok: true, slug: parsed.row.slug };
}

/**
 * Refuses while products still belong to the category. The FK
 * (on delete restrict) is the real guarantee; the count check only gives a
 * readable message, and 23503 covers a product added in between.
 */
export async function deleteCategory(id: unknown): Promise<ActionResult> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: "Invalid category." };
  const admin = await getAdmin();
  if (!admin) return { ok: false, error: "You must be signed in as an admin." };

  const { count } = await admin.supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id)
    .eq("site", site.id);
  if (count) return { ok: false, error: inUseMessage(count) };

  const { data, error } = await admin.supabase.from("categories").delete().eq("id", id).eq("site", site.id).select("id");
  if (error?.code === "23503") return { ok: false, error: "Products were just added to this category. Move them first." };
  if (error) return { ok: false, error: "Could not delete the category. Please try again." };
  if (!data?.length) return { ok: false, error: "Category not found or already deleted." };

  revalidatePath("/", "layout");
  return { ok: true };
}

const inUseMessage = (n: number) =>
  `${n} ${n === 1 ? "product still uses" : "products still use"} this category. Move ${n === 1 ? "it" : "them"} to another category or delete ${n === 1 ? "it" : "them"} first.`;

/**
 * next/image only serves hosts listed in next.config.ts (Supabase Storage).
 * Any other host would crash the product card, so reject it here.
 */
function isAllowedImageUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

export type SignInState = { error?: string };

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // Same message for both failures, so the form doesn't reveal which emails exist.
  if (error) return { error: "Incorrect email or password." };

  if (!isAdmin(data.user)) {
    await supabase.auth.signOut();
    return { error: "This account doesn't have admin access." };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
