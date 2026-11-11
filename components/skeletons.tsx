/*
 * Loading placeholders shown instantly while a page streams in (loading.tsx).
 * They mirror the real layouts, so nothing jumps when content arrives (CLS).
 * Server Components, no JS.
 */

const block = "animate-pulse rounded-xl bg-secondary";

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-xl border bg-card">
          <div className="aspect-square animate-pulse bg-muted" />
          <div className="space-y-3 p-4">
            <div className={`${block} h-5 w-20 rounded-full`} />
            <div className={`${block} h-4 w-4/5`} />
            <div className={`${block} h-5 w-14`} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Heading + intro lines + product grid: category and search pages. */
export function ListingSkeleton() {
  return (
    <div className="container py-8 md:py-12" aria-busy="true" aria-label="Loading">
      <div className={`${block} h-4 w-40`} />
      <div className={`${block} mt-8 h-10 w-72 max-w-full`} />
      <div className={`${block} mt-4 h-5 w-[28rem] max-w-full`} />
      <div className="mt-10">
        <ProductGridSkeleton />
      </div>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="container py-8 md:py-12" aria-busy="true" aria-label="Loading product">
      <div className={`${block} h-4 w-56`} />
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="aspect-square animate-pulse rounded-2xl bg-muted" />
        <div className="space-y-5">
          <div className={`${block} h-4 w-24`} />
          <div className={`${block} h-10 w-4/5`} />
          <div className={`${block} h-9 w-32`} />
          <div className={`${block} h-36 w-full rounded-2xl`} />
          <div className={`${block} h-24 w-full rounded-2xl`} />
        </div>
      </div>
    </div>
  );
}
