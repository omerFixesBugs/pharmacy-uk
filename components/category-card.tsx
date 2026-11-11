import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategorySummary } from "@/lib/actions/product.actions";
import { ImagePlaceholder } from "@/components/product-ui";

/** Category tile: image, name, short description, product count. One big link. */
export function CategoryCard({ category }: { category: CategorySummary }) {
  return (
    <Link
      href={`/category/${category.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-[transform,box-shadow] duration-300 ease-smooth hover:-translate-y-0.5 hover:shadow-lifted"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-muted">
        {category.image_url ? (
          <Image
            src={category.image_url}
            alt=""
            fill
            sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.03]"
          />
        ) : (
          <ImagePlaceholder />
        )}
      </div>

      <div className="flex flex-1 items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <h2 className="text-lg transition-colors group-hover:text-primary">{category.name}</h2>
          {category.description && (
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {category.description}
            </p>
          )}
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-primary">
            {category.product_count} {category.product_count === 1 ? "product" : "products"}
          </p>
        </div>
        <span
          aria-hidden
          className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary transition-all duration-300 ease-smooth group-hover:translate-x-0.5 group-hover:bg-primary group-hover:text-primary-foreground"
        >
          <ArrowRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}
