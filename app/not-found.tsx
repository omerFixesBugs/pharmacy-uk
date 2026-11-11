import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container flex flex-col items-center py-24 text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="mt-2 text-3xl md:text-4xl">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        The product may have been renamed or removed. Try searching, or head back to the homepage.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex h-11 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
      >
        Back to home
      </Link>
    </div>
  );
}
