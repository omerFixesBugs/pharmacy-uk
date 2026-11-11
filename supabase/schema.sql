-- =============================================================================
-- Medicine store schema: categories, products, stock status, SEO fields, RLS.
-- Run once in the Supabase SQL editor (or save as a migration).
--
-- Admins: a user is an admin when their JWT carries app_metadata.role = 'admin'.
-- app_metadata can only be written with the service-role key (never by the user
-- themselves), so it is safe to trust here. Grant admin with:
--   update auth.users
--   set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
--   where email = 'you@example.com';
-- The user must sign in again to get a fresh JWT.
-- =============================================================================

-- Stock labels, exactly as shown on the storefront.
create type public.stock_status as enum ('In Stock', 'Out of Stock');

-- -----------------------------------------------------------------------------
-- categories
-- -----------------------------------------------------------------------------
create table public.categories (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 120),
  -- URL-safe, lowercase, hyphenated: "pain-relief"
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description      text,
  image_url        text,
  -- SEO: Google truncates titles at ~60 chars and descriptions at ~160.
  meta_title       text check (char_length(meta_title) <= 70),
  meta_description text check (char_length(meta_description) <= 160),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- products
-- -----------------------------------------------------------------------------
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 200),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- Long-form: usage instructions, dosage, warnings, ingredients.
  description      text,
  -- GBP. numeric, never float, for money.
  price            numeric(10, 2) not null check (price >= 0),
  -- The "was" price. Null = not on sale. When set, it must be >= price,
  -- so a "sale" can never show a fake higher-than-original saving.
  regular_price    numeric(10, 2) check (regular_price is null or regular_price >= price),
  image_urls       text[] not null default '{}',
  -- Deleting a category is blocked while products still use it,
  -- so products never silently lose their category.
  category_id      uuid references public.categories (id) on delete restrict,
  stock_status     public.stock_status not null default 'In Stock',
  meta_title       text check (char_length(meta_title) <= 70),
  meta_description text check (char_length(meta_description) <= 160),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Category listing pages filter on this; Postgres does not index FKs by itself.
create index products_category_id_idx on public.products (category_id);

-- -----------------------------------------------------------------------------
-- Keep updated_at honest (feeds sitemap <lastmod> later).
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
-- True only for users whose server-controlled app_metadata says role = admin.
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

alter table public.categories enable row level security;
alter table public.products   enable row level security;

-- Public (anonymous visitors and signed-in shoppers) can READ only.
create policy "Anyone can read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Anyone can read products"
  on public.products for select
  to anon, authenticated
  using (true);

-- Only admins can write. With RLS on and no matching policy, writes are denied,
-- so shoppers and anonymous users get nothing beyond SELECT.
create policy "Admins can insert categories"
  on public.categories for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update categories"
  on public.categories for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete categories"
  on public.categories for delete
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can insert products"
  on public.products for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update products"
  on public.products for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Image storage (admin uploads). Run once; safe to re-run.
-- Public bucket: anyone can VIEW images (they're on the storefront), only
-- admins can upload, replace or delete. 4 MB cap and image types only,
-- enforced by Storage itself.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 4194304, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload images" on storage.objects;
create policy "Admins can upload images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'images' and (select public.is_admin()));

drop policy if exists "Admins can update images" on storage.objects;
create policy "Admins can update images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));

drop policy if exists "Admins can delete images" on storage.objects;
create policy "Admins can delete images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
