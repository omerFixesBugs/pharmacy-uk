"use client";

import { TriangleAlert } from "lucide-react";

/**
 * Admin-only error screen, so a failure here never shows the shopper-facing
 * message from app/error.tsx. Mutations don't land here (they go through
 * runAction); this is for the page itself failing to load (e.g. Supabase down).
 */
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container flex flex-col items-center py-24 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <TriangleAlert aria-hidden className="size-6" />
      </span>
      <h1 className="mt-5 text-2xl">The admin panel couldn&apos;t load</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The database may be briefly unavailable. Your data is safe. Try again, and if it keeps happening, check the
        Supabase status page.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 inline-flex h-11 items-center rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-soft hover:bg-primary/90"
      >
        Try again
      </button>
    </div>
  );
}
