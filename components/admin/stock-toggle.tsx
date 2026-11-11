"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setStockStatus } from "@/lib/actions/admin.actions";
import type { StockStatus } from "@/lib/actions/product.actions";
import { cn } from "@/lib/utils";
import { runAction } from "@/components/admin/ui";

/**
 * One-click In Stock / Out of Stock switch. It flips instantly (optimistic);
 * if the server refuses, React rolls it back and the error shows inline.
 */
export function StockToggle({ productId, productName, status }: { productId: string; productName: string; status: StockStatus }) {
  const [optimistic, setOptimistic] = useOptimistic(status);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const inStock = optimistic === "In Stock";

  function toggle() {
    const next: StockStatus = inStock ? "Out of Stock" : "In Stock";
    setError(null);
    startTransition(async () => {
      setOptimistic(next);
      const result = await runAction(() => setStockStatus(productId, next));
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={inStock}
        aria-label={`${productName} in stock`}
        onClick={toggle}
        disabled={pending}
        className={cn(
          "inline-flex h-9 items-center gap-2.5 rounded-full border py-1 pl-1 pr-3.5 text-sm font-medium transition-colors duration-200 ease-smooth disabled:cursor-wait",
          inStock ? "border-success/20 bg-success-soft text-success" : "bg-secondary text-muted-foreground",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "relative h-6 w-10 rounded-full transition-colors duration-200 ease-smooth",
            inStock ? "bg-success" : "bg-muted-foreground/40",
          )}
        >
          <span
            className={cn(
              "absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-smooth",
              inStock && "translate-x-4",
            )}
          />
        </span>
        {optimistic}
      </button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
