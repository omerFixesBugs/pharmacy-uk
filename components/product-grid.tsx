import type { ProductSummary } from "@/lib/actions/product.actions";
import { ProductCard } from "@/components/product-card";

/**
 * Responsive product grid: 2 columns on phones, 3 on tablets, 4 on desktop.
 * `priorityCount` preloads that many images. Use 4 when the grid is the first
 * thing on screen, 0 when it's below the fold.
 */
export function ProductGrid({
  products,
  priorityCount = 4,
}: {
  products: ProductSummary[];
  priorityCount?: number;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
      {products.map((product, i) => (
        <li key={product.id}>
          <ProductCard product={product} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
