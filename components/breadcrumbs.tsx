import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "@/components/json-ld";

type Crumb = { name: string; href?: string };

/**
 * Visible breadcrumb trail plus matching BreadcrumbList structured data,
 * which Google shows in place of the raw URL in search results.
 * The last crumb (current page) has no href.
 */
/** `siteUrl`: the site origin, so the structured data has absolute URLs (Google requires them). */
export function Breadcrumbs({ items, siteUrl }: { items: Crumb[]; siteUrl: string }) {
  return (
    <>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          {items.map((item, i) => (
            <li key={item.href ?? item.name} className="flex min-w-0 items-center gap-1.5">
              {i > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0" />}
              {item.href ? (
                <Link href={item.href} className="rounded transition-colors hover:text-primary">
                  {item.name}
                </Link>
              ) : (
                <span aria-current="page" className="line-clamp-1 text-foreground">
                  {item.name}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: item.name,
            ...(item.href && { item: new URL(item.href, siteUrl).toString() }),
          })),
        }}
      />
    </>
  );
}
