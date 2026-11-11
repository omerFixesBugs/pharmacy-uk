-- =============================================================================
-- 002: one database, many websites.
-- Run once in the Supabase SQL editor AFTER schema.sql. Safe to re-run.
--
-- Every category and product belongs to one site (its SITE_ID env var).
-- Existing rows become site 'main'. Slugs only need to be unique per site, so
-- two sites can both have /product/paracetamol-500mg.
-- =============================================================================

alter table public.categories add column if not exists site text not null default 'main';
alter table public.products   add column if not exists site text not null default 'main';

alter table public.categories drop constraint if exists categories_site_format;
alter table public.categories add constraint categories_site_format check (site ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
alter table public.products drop constraint if exists products_site_format;
alter table public.products add constraint products_site_format check (site ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- Slugs: unique per site instead of globally.
alter table public.categories drop constraint if exists categories_slug_key;
alter table public.products   drop constraint if exists products_slug_key;
create unique index if not exists categories_site_slug_key on public.categories (site, slug);
create unique index if not exists products_site_slug_key   on public.products (site, slug);

-- A product's category must be on the same site. The FK still blocks deleting
-- a category that has products (on delete restrict).
create unique index if not exists categories_id_site_key on public.categories (id, site);
alter table public.products drop constraint if exists products_category_id_fkey;
alter table public.products drop constraint if exists products_category_same_site_fkey;
alter table public.products
  add constraint products_category_same_site_fkey
  foreign key (category_id, site) references public.categories (id, site) on delete restrict;

-- Homepage "popular" and per-site listings.
create index if not exists products_site_popular_idx on public.products (site, stock_status, created_at desc);
