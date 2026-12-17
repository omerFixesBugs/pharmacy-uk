import Link from "next/link";
import Form from "next/form";
import { Search } from "lucide-react";
import { CartButton } from "@/components/cart-button";
import type { SiteContact } from "@/lib/site";

/**
 * Sticky, translucent header. This is a Server Component, so only CartButton
 * hydrates. The search box is a plain GET form to /search?q=…. It works
 * before JS loads, and next/form turns it into a client-side navigation
 * once JS is ready.
 */
export function SiteHeader({ site }: { site: SiteContact }) {
  return (
    <header data-storefront className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container flex h-16 items-center gap-3 md:h-[72px] md:gap-8">
        {/* Logo */}
        <Link
          href="/"
          // min-w-0 + truncate: on narrow phones the name shortens instead of
          // pushing the cart icon off-screen.
          className="flex min-w-0 items-center gap-2 rounded-xl text-base font-bold tracking-tight text-primary sm:text-lg"
        >
          <LogoMark />
          <span className="truncate">{site.name}</span>
        </Link>

        {/* Primary nav */}
        <nav aria-label="Main" className="ml-auto shrink-0 md:ml-0">
          <Link
            href="/categories"
            className="inline-flex h-11 items-center rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors duration-200 ease-smooth hover:bg-accent hover:text-primary"
          >
            Categories
          </Link>
        </nav>

        {/* Desktop search: fills the middle of the bar */}
        <SearchForm className="hidden flex-1 md:block" />

        <CartButton />
      </div>

      {/* Mobile search: full-width second row, always visible (search drives sales) */}
      <div className="container pb-3 md:hidden">
        <SearchForm />
      </div>
    </header>
  );
}

/** GET form to /search?q=…. Reused (pre-filled) at the top of the search page. */
export function SearchForm({ className, defaultValue }: { className?: string; defaultValue?: string }) {
  return (
    <Form action="/search" role="search" className={className}>
      <label className="relative block">
        <span className="sr-only">Search medicines and health products</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          name="q"
          required
          defaultValue={defaultValue}
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Search medicines, symptoms, brands…"
          // text-base on mobile stops iOS Safari zooming in on focus.
          className="h-11 w-full rounded-xl border bg-secondary/60 pl-10 pr-4 text-base text-foreground shadow-none transition-[background-color,box-shadow] duration-200 ease-smooth placeholder:text-muted-foreground hover:bg-secondary focus:bg-background focus:shadow-soft md:text-sm"
        />
      </label>
    </Form>
  );
}

/** Simple medical-cross mark, inline SVG (no extra request). */
function LogoMark() {
  return (
    <span
      aria-hidden
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
        <path d="M9.5 3h5a1 1 0 0 1 1 1v4.5H20a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-4.5V20a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-4.5H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h4.5V4a1 1 0 0 1 1-1Z" />
      </svg>
    </span>
  );
}
