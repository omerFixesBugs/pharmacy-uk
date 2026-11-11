"use client";

/**
 * Shown when a page throws (e.g. Supabase unreachable). The header and the
 * WhatsApp button stay visible, so the shopper can still reach the business.
 * In production Next.js hides the real error message from the browser.
 */
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container flex flex-col items-center py-24 text-center">
      <h1 className="text-3xl md:text-4xl">Something went wrong</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        We couldn&apos;t load this page just now. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 inline-flex h-11 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
      >
        Try again
      </button>
    </div>
  );
}
