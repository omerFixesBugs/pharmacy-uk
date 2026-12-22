# CLAUDE.md: project context and handover

Any agent working in this repo: read this first. It holds the context, decisions
and plan that the code alone doesn't show. Keep it up to date when a decision changes.

## What this is

A **paid client build**: a UK online pharmacy storefront plus a central dashboard
(a small CMS) that runs **many pharmacy websites from one codebase and one database**.

- The client is Bangladeshi (quotes go out in BDT, roughly 10k). The **customers are in the UK**.
- Phase 1 was 2 sites. The system has to scale to 6 or more (it is built for unlimited sites).
- Checkout is **WhatsApp**: the cart becomes a prefilled wa.me message to the pharmacy.
  There is no online payment. WhatsApp clicks are tracked as leads in Vercel Analytics.
- The quality bar is "live for paying customers": industry-grade design, speed and UK compliance (MHRA/GPhC).
- SEO will be sold to the client as a separate monthly service. Blog plus GEO (being found by
  Google *and* by AI assistants) is a top priority.

### Regulatory line (do not cross)
The client's brief points at sleeping-tablet (POM) sites as examples. **We only build a licensed
GSL/P-medicine store.** No features or SEO for selling prescription-only medicines without a
prescription. Regulatory details such as P-medicine consultation checks and paracetamol pack
limits are **flagged for the client to confirm**. Don't decide them yourself.

## Stack

- Next.js 15 (App Router), React 19, TypeScript, Tailwind 3, zustand (cart), lucide icons.
- Supabase: Postgres + Auth + Storage (`images` bucket). RLS on everything.
- Vercel hosting (one project for every site), Vercel Analytics and Speed Insights.
- Scripts: `npm run dev`, `npm run build`, `npm run typecheck`.

## How it works (architecture)

- **Host-based multi-site routing.** `middleware.ts` rewrites `/path` to `/<host>/path`, so
  `app/[host]/...` renders whichever site owns the visitor's domain (`lib/site.ts`,
  `lib/site-host.ts`). There's no database call in middleware, and pages stay statically cached per site.
- **Sites live in the `sites` table** (name, domain, WhatsApp number, GPhC number, superintendent,
  address, MHRA links, Google verification). Adding a website means a new row plus DNS. No code change.
- **Every category and product has a `site` column.** Slugs are unique per site.
- **Dashboard** at `/admin` (`app/admin/`). With `ADMIN_HOST` set it opens only on that domain
  (e.g. admin.clientcompany.co.uk) and `/admin` returns 404 on shop domains. Locally it works on localhost.
  It has a site switcher, "Add website", product/category CRUD, image upload and stock toggles.
- **Auth:** a user is an admin when `app_metadata.role = 'admin'`. There is one full-access role.
  Checks happen in three places: middleware, then `getAdmin()` in pages and server actions, then RLS
  (`public.is_admin()`). Grant admin in SQL (see the top of `supabase/schema.sql`), then sign in again.
- **Automatic domains:** `lib/vercel.ts` uses `VERCEL_API_TOKEN` / `VERCEL_PROJECT_ID` / `VERCEL_TEAM_ID`
  to attach domains to the Vercel project. Without them the dashboard shows the manual steps instead.
- **Local dev for other sites:** `http://<site-id>.localhost:3000`. The default site is `DEFAULT_SITE_ID` (`main`).
- Server actions: `lib/actions/admin.actions.ts` (CRUD, upload, sites, sign-in),
  `product.actions.ts` (queries, sitemap, search), `cart.actions.ts`.
- SEO already done: per-site `sitemap.xml` and `robots.txt`, JSON-LD, OG/Twitter images, meta fields
  (title ≤70, description ≤160), security headers in `next.config.ts`.

## Database setup (new Supabase project)

Run these in the Supabase SQL editor **in this order**:
1. `supabase/schema.sql`
2. `supabase/migrations/002_multisite.sql`
3. `supabase/migrations/003_sites.sql`
4. `supabase/migrations/004_images_bucket.sql`

Migrations are safe to re-run. All four have already been run on the current Supabase project.

## Environment variables

Listed and explained in `.env.example`. Copy it to `.env.local`. `.env.local` is **not in git**.
Get the values from the Supabase dashboard (Project Settings → API) and the Vercel dashboard.

## Hosting and accounts decision (2026-12-14)

**Everything goes on the client's own accounts**: Vercel (Pro), Supabase, domains and email.
No agency or personal accounts for production. The client buys their own Vercel and domains.

## Roadmap (agreed 2026-12-01)

Approved: a central multi-site CMS (unlimited sites, one Vercel project, host-based routing,
dashboard on the client's own domain, 3 themes, Tiptap blog editor, Vercel API token for automatic
domains, one full-access role).

| # | Step | Status |
|---|---|---|
| 1 | `sites` table + host routing | Done (003 + 004 SQL run) |
| 2 | Dashboard + site switcher + "Add website" | Code done; **signed-in flows not yet tested end to end** |
| 3 | 3 themes (each site picks one) | Next |
| 4 | Blog + GEO (Tiptap editor, articles, structured data for Google and AI assistants) | To do, top priority after themes |
| 5 | Editable pages + pharmacist profile | To do |
| 6 | Spreadsheet (CSV/XLSX) product import | To do |

Known launch gaps to keep in mind: test the signed-in admin flows, fill in each site's real
GPhC/MHRA/superintendent details, have the client confirm the legal pages (privacy, terms,
delivery) before they go live, and put production on the client's accounts.

## Links

- Client meeting checklist (Claude artifact): https://claude.ai/artifact/6tq6dVwDw1wGmMyybV6QsR
- GitHub: https://github.com/omerFixesBugs/pharmacy-uk

## Working conventions

- Smallest correct change. Match the existing style. Ask before adding dependencies.
- Never weaken RLS or admin checks. Validate every server action input (they take `unknown`).
- Any new table gets a `site` column, RLS and a numbered migration in `supabase/migrations/`.
- Agree a short plan with the developer before building anything users will see.
