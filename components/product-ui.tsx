import { Pill } from "lucide-react";
import type { StockStatus } from "@/lib/actions/product.actions";
import { cn, formatGBP } from "@/lib/utils";

/*
 * Small presentational pieces shared by product cards, the product page and the cart.
 */

/** "In Stock" in calming teal, "Out of Stock" in neutral slate. Text, not color alone, carries the meaning. */
export function StockBadge({ status, className }: { status: StockStatus; className?: string }) {
  const inStock = status === "In Stock";
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        inStock ? "bg-success-soft text-success" : "bg-secondary text-muted-foreground",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-1.5 rounded-full", inStock ? "bg-success" : "bg-muted-foreground/50")}
      />
      {status}
    </span>
  );
}

/** Current price, plus the struck-through "was" price when on sale. */
export function Price({
  price,
  regularPrice,
  size = "md",
  className,
}: {
  price: number;
  regularPrice: number | null;
  size?: "md" | "lg";
  className?: string;
}) {
  const onSale = regularPrice !== null && regularPrice > price;
  return (
    <p className={cn("flex items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-display font-bold",
          onSale ? "text-sale" : "text-foreground",
          size === "lg" ? "text-3xl tracking-tight" : "text-base tabular-nums",
        )}
      >
        {formatGBP(price)}
      </span>
      {onSale && (
        <>
          {/* Screen readers skip <s> styling, so say it in words. */}
          <span className="sr-only">, was</span>
          <s className={cn("font-display tabular-nums text-muted-foreground", size === "lg" ? "text-lg" : "text-sm")}>
            {formatGBP(regularPrice)}
          </s>
        </>
      )}
    </p>
  );
}

/** Calm branded tile for products with no photo yet. Fills its (relative) parent. */
export function ImagePlaceholder() {
  return (
    <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-secondary">
      <Pill aria-hidden className="size-1/4 text-primary/20" strokeWidth={1.25} />
    </div>
  );
}
