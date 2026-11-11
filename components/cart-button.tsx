"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { selectCartCount, useCart, useCartHydrated } from "@/lib/cart-store";

/**
 * The only client component in the header, so it is the only header JS
 * shipped to the browser. It shows the saved cart's count once loaded.
 */
export function CartButton() {
  const hydrated = useCartHydrated();
  const storeCount = useCart(selectCartCount);
  const count = hydrated ? storeCount : 0; // server HTML always shows 0

  return (
    <Link
      href="/cart"
      aria-label={count === 1 ? "Cart, 1 item" : `Cart, ${count} items`}
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors duration-200 ease-smooth hover:bg-accent hover:text-primary"
    >
      <ShoppingBag className="size-5" aria-hidden />
      {count > 0 && (
        <span
          // key re-mounts the badge on change, which replays the zoom-in "pop".
          key={count}
          aria-hidden
          className="absolute right-1 top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-5 text-primary-foreground animate-in zoom-in-50 duration-300"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
