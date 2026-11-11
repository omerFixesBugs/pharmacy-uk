"use client";

import { useEffect, useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { cn } from "@/lib/utils";

/**
 * Primary buy-box action. It only writes to the store and never renders
 * stored state, so server and client HTML are identical (no hydration risk).
 * Confirms for 2s; the header badge also "pops".
 */
export function AddToCartButton({ productId, disabled }: { productId: string; disabled: boolean }) {
  const add = useCart((s) => s.add);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 2000);
    return () => clearTimeout(t);
  }, [added]);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          add(productId);
          setAdded(true);
        }}
        className={cn(
          "inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl px-5 text-base font-semibold shadow-soft transition-all duration-300 ease-smooth",
          "bg-primary text-primary-foreground hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-lifted active:translate-y-0",
          "disabled:pointer-events-none disabled:bg-secondary disabled:text-muted-foreground disabled:shadow-none",
          added && "bg-success hover:bg-success",
        )}
      >
        {disabled ? (
          "Out of stock"
        ) : added ? (
          <>
            <Check aria-hidden className="size-5 animate-in zoom-in-50 duration-200" /> Added to cart
          </>
        ) : (
          <>
            <ShoppingBag aria-hidden className="size-5" /> Add to cart
          </>
        )}
      </button>
      {/* Announce the result to screen readers. */}
      <span aria-live="polite" className="sr-only">
        {added ? "Added to cart" : ""}
      </span>
    </>
  );
}
