import Image from "next/image";
import Link from "next/link";
import type { ProductSummary } from "@/lib/actions/product.actions";
import { ImagePlaceholder, Price, StockBadge } from "@/components/product-ui";
import { cn } from "@/lib/utils";

/**
 * Grid card: image, stock label, name, price. The whole card is one link, a
 * big tap target. Hover lift is CSS only, so no client JS.
 */
export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductSummary;
  /** Preload the image. Pass true for the first visible row (helps LCP). */
  priority?: boolean;
}) {
  const image = product.image_urls[0];
  const outOfStock = product.stock_status === "Out of Stock";

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-soft transition-[transform,box-shadow] duration-300 ease-smooth hover:-translate-y-0.5 hover:shadow-lifted"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            priority={priority}
            // Matches the grid: 2 cols mobile, 3 tablet, 4 desktop (container caps at 1280px).
            sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={cn(
              // object-contain: medicine packshots must never be cropped.
              "object-contain p-4 transition-transform duration-500 ease-smooth group-hover:scale-[1.03]",
              outOfStock && "opacity-60",
            )}
          />
        ) : (
          <ImagePlaceholder />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <StockBadge status={product.stock_status} />
        <h2 className="line-clamp-2 text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-primary md:text-base">
          {product.name}
        </h2>
        <Price price={product.price} regularPrice={product.regular_price} className="mt-auto pt-1" />
      </div>
    </Link>
  );
}
