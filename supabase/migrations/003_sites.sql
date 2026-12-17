-- =============================================================================
-- 003: websites live in the database, not in env vars.
-- Run once in the Supabase SQL editor AFTER 002_multisite.sql. Safe to re-run.
--
-- One row per website. A visitor's domain picks the row (see middleware.ts and
-- lib/site.ts), so adding a website is a new row plus a DNS record: no code
-- change and no new Vercel project.
-- =============================================================================

create table if not exists public.sites (
  id          text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- The canonical host, lowercase, no scheme or port, e.g. www.example.co.uk.
  -- Null while the site is being set up (reachable only on preview hosts).
  domain      text unique check (domain ~ '^[a-z0-9.-]+$'),
  name        text not null check (length(name) between 1 and 80),
  description text not null default '' check (length(description) <= 300),
  -- Digits only, international format, no "+" (wa.me requirement).
  whatsapp_number text not null default '' check (whatsapp_number ~ '^[0-9]*$'),
  -- UK regulatory details shown in the footer. Empty = "To be added".
  gphc_number        text,
  superintendent     text,
  registered_address text,
  mhra_register_url  text,
  mhra_logo_url      text,
  google_site_verification text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists sites_set_updated_at on public.sites;
create trigger sites_set_updated_at before update on public.sites
  for each row execute function public.set_updated_at();

alter table public.sites enable row level security;

drop policy if exists "Anyone can read sites" on public.sites;
create policy "Anyone can read sites" on public.sites for select to anon, authenticated using (true);

drop policy if exists "Admins can insert sites" on public.sites;
create policy "Admins can insert sites" on public.sites for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "Admins can update sites" on public.sites;
create policy "Admins can update sites" on public.sites for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Admins can delete sites" on public.sites;
create policy "Admins can delete sites" on public.sites for delete to authenticated
  using ((select public.is_admin()));

-- The existing website. Fill in its domain and details in the dashboard (or here).
insert into public.sites (id, name, description)
values ('main', 'CarePoint Pharmacy',
        'Trusted UK online pharmacy. Genuine medicines and healthcare essentials, delivered fast and discreetly.')
on conflict (id) do nothing;

-- Every category and product must belong to a real site. Deleting a site that
-- still has categories is refused; empty it first.
alter table public.categories drop constraint if exists categories_site_fkey;
alter table public.categories add constraint categories_site_fkey
  foreign key (site) references public.sites (id) on update cascade on delete restrict;
alter table public.products drop constraint if exists products_site_fkey;
alter table public.products add constraint products_site_fkey
  foreign key (site) references public.sites (id) on update cascade on delete restrict;
