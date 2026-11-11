import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Cart holds product ids and quantities only. Prices are deliberately NOT
 * stored here: the cart page re-reads names and prices from the database
 * (lib/actions/cart.actions.ts), because anything in localStorage can be
 * edited by the shopper.
 */
export type CartItem = { productId: string; quantity: number };

/**
 * Max 3 units per product, in line with standard UK OTC guidance. The
 * pharmacist still approves every order over WhatsApp.
 * ponytail: flat cap for every product. Add a per-product max_quantity column
 * if some items need a different limit.
 */
export const MAX_QUANTITY = 3;

type CartState = {
  items: CartItem[];
  add: (productId: string, quantity?: number) => void;
  /** Sets an exact quantity; 0 or less removes the line. */
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const clamp = (n: number) => Math.min(Math.max(n, 0), MAX_QUANTITY);

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (productId, quantity = 1) =>
        set((s) => {
          const existing = s.items.find((i) => i.productId === productId);
          return {
            items: existing
              ? s.items.map((i) =>
                  i.productId === productId ? { ...i, quantity: clamp(i.quantity + quantity) } : i,
                )
              : [...s.items, { productId, quantity: clamp(quantity) }],
          };
        }),
      setQuantity: (productId, quantity) =>
        set((s) => ({
          items:
            quantity <= 0
              ? s.items.filter((i) => i.productId !== productId)
              : s.items.map((i) => (i.productId === productId ? { ...i, quantity: clamp(quantity) } : i)),
        })),
      remove: (productId) =>
        set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "cart",
      // Server HTML always renders an empty cart. localStorage is loaded only
      // after mount (useCartHydrated), so the first client render matches the
      // server exactly and there is no hydration mismatch.
      skipHydration: true,
    },
  ),
);

/** Total units in the cart, for the header badge. */
export const selectCartCount = (s: CartState) =>
  s.items.reduce((n, i) => n + i.quantity, 0);

/**
 * Loads the saved cart after mount and reports when it's ready. Until then,
 * components render their "empty / loading" state, the same HTML the server sent.
 * Safe to call from several components; the cart is only read once.
 */
export function useCartHydrated() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const unsubscribe = useCart.persist.onFinishHydration(() => setHydrated(true));
    if (useCart.persist.hasHydrated()) setHydrated(true);
    else void useCart.persist.rehydrate();
    return unsubscribe;
  }, []);

  return hydrated;
}
