"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { getCartProducts } from "@/lib/actions/cart.actions";
import type { ProductSummary } from "@/lib/actions/product.actions";
import { MAX_QUANTITY, useCart, useCartHydrated } from "@/lib/cart-store";
import type { SiteContact } from "@/lib/site";
import { formatGBP } from "@/lib/utils";
import { orderText, subtotalPence, whatsappHref } from "@/lib/whatsapp";
import { ImagePlaceholder, StockBadge } from "@/components/product-ui";
import { WhatsAppIcon } from "@/components/whatsapp-button";

/**
 * Cart page body.
 *
 * Flow: load the saved cart (ids + quantities) -> ask the server for live
 * names, prices and stock -> render. Prices shown and sent to WhatsApp always
 * come from the database response, never from the browser.
 *
 * Hydration: the server renders the skeleton, and so does the first client
 * render (hydrated = false), so the HTML matches exactly.
 */
export function CartView({ site }: { site: SiteContact }) {
  const hydrated = useCartHydrated();
  const items = useCart((s) => s.items);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  // Refetch only when the SET of products changes, not on quantity changes.
  const idsKey = useMemo(() => items.map((i) => i.productId).sort().join(","), [items]);
  const [fetched, setFetched] = useState<{ key: string; products: Map<string, ProductSummary> } | null>(null);
  const [failed, setFailed] = useState(false);
  const [removedCount, setRemovedCount] = useState(0);

  useEffect(() => {
    if (!hydrated) return;
    if (!idsKey) {
      setFetched({ key: "", products: new Map() });
      return;
    }
    let cancelled = false;
    setFailed(false);
    getCartProducts(site.id, idsKey.split(","))
      .then((rows) => {
        if (!cancelled) setFetched({ key: idsKey, products: new Map(rows.map((p) => [p.id, p])) });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, idsKey, site.id]);

  // Drop items the database no longer has (deleted products), and tell the shopper.
  useEffect(() => {
    if (!fetched || fetched.key !== idsKey) return;
    const missing = items.filter((i) => !fetched.products.has(i.productId));
    if (missing.length === 0) return;
    missing.forEach((i) => remove(i.productId));
    setRemovedCount((n) => n + missing.length);
  }, [fetched, idsKey, items, remove]);

  if (!hydrated || (!fetched && !failed)) return <CartSkeleton />;

  if (failed) {
    return (
      <Notice title="We couldn't load your cart" body="Please check your connection and refresh the page." />
    );
  }

  const lines = items.flatMap((item) => {
    const product = fetched?.products.get(item.productId);
    return product ? [{ ...product, quantity: item.quantity }] : [];
  });

  if (lines.length === 0) {
    return (
      <Notice
        title="Your cart is empty"
        body={
          removedCount > 0
            ? "Some items were removed because they're no longer available."
            : "Browse our categories to find what you need."
        }
        action={{ href: "/categories", label: "Shop by category" }}
      />
    );
  }

  // Out-of-stock lines stay visible but are excluded from the total and the order.
  const orderable = lines.filter((l) => l.stock_status === "In Stock");
  const subtotal = subtotalPence(orderable) / 100;
  const unavailableCount = lines.length - orderable.length;

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <section aria-label="Cart items">
        {removedCount > 0 && (
          <p role="status" className="mb-4 rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
            {removedCount === 1 ? "1 item was" : `${removedCount} items were`} removed because{" "}
            {removedCount === 1 ? "it's" : "they're"} no longer available.
          </p>
        )}

        <ul className="divide-y rounded-2xl border bg-card shadow-soft">
          {lines.map((line) => {
            const outOfStock = line.stock_status === "Out of Stock";
            return (
              <li key={line.id} className="flex gap-4 p-4 sm:p-5">
                <Link
                  href={`/product/${line.slug}`}
                  className="relative size-20 shrink-0 overflow-hidden rounded-xl border bg-muted sm:size-24"
                >
                  {line.image_urls[0] ? (
                    <Image src={line.image_urls[0]} alt="" fill sizes="96px" className="object-contain p-2" />
                  ) : (
                    <ImagePlaceholder />
                  )}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/product/${line.slug}`}
                        className="line-clamp-2 font-medium leading-snug hover:text-primary"
                      >
                        {line.name}
                      </Link>
                      <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">
                        {formatGBP(line.price)} each
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums">
                      {outOfStock ? "–" : formatGBP((Math.round(line.price * 100) * line.quantity) / 100)}
                    </p>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    {outOfStock ? (
                      <StockBadge status={line.stock_status} />
                    ) : (
                      <QuantityStepper
                        name={line.name}
                        quantity={line.quantity}
                        onChange={(q) => setQuantity(line.id, q)}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => remove(line.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
                    >
                      <Trash2 aria-hidden className="size-4" />
                      Remove<span className="sr-only"> {line.name}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <Link href="/categories" className="mt-5 inline-block text-sm font-semibold text-primary hover:underline">
          ← Continue shopping
        </Link>
      </section>

      {/* ---------- Order summary ---------- */}
      <aside
        aria-label="Order summary"
        className="flex flex-col gap-4 rounded-2xl border bg-card p-6 shadow-soft lg:sticky lg:top-24"
      >
        <h2 className="text-lg">Order summary</h2>
        <dl className="flex items-baseline justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="text-2xl font-semibold tabular-nums">{formatGBP(subtotal)}</dd>
        </dl>
        <p className="text-sm text-muted-foreground">
          Delivery and the final total are confirmed with you on WhatsApp.
          {unavailableCount > 0 && " Out-of-stock items aren't included in your order."}
        </p>

        {site.whatsappNumber && orderable.length > 0 ? (
          <a
            href={whatsappHref(site, orderText(site, orderable))}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#1da851] px-5 text-base font-semibold text-white shadow-soft transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:bg-[#178f45] hover:shadow-lifted active:translate-y-0"
          >
            <WhatsAppIcon className="size-5" />
            Checkout via WhatsApp
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <p className="rounded-xl bg-secondary px-4 py-3 text-center text-sm text-muted-foreground">
            {orderable.length === 0 ? "No in-stock items to order yet." : "Checkout is temporarily unavailable."}
          </p>
        )}
      </aside>
    </div>
  );
}

function QuantityStepper({
  name,
  quantity,
  onChange,
}: {
  name: string;
  quantity: number;
  onChange: (quantity: number) => void;
}) {
  const btn =
    "inline-flex size-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent hover:text-primary disabled:pointer-events-none disabled:opacity-40";
  return (
    <div className="inline-flex items-center rounded-xl border bg-background p-0.5" role="group" aria-label={`Quantity of ${name}`}>
      {/* At 1, minus removes the line (setQuantity(0)). */}
      <button type="button" className={btn} onClick={() => onChange(quantity - 1)} aria-label="Decrease quantity">
        <Minus aria-hidden className="size-4" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= MAX_QUANTITY}
        aria-label="Increase quantity"
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}

function Notice({ title, body, action }: { title: string; body: string; action?: { href: string; label: string } }) {
  return (
    <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed bg-muted px-6 py-16 text-center">
      <ShoppingBag aria-hidden className="size-10 text-primary/40" strokeWidth={1.5} />
      <h2 className="mt-4 text-lg">{title}</h2>
      <p className="mt-2 max-w-sm text-muted-foreground">{body}</p>
      {action && (
        <Link
          href={action.href}
          className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]" aria-busy="true" aria-label="Loading your cart">
      <div className="h-64 animate-pulse rounded-2xl bg-secondary" />
      <div className="h-56 animate-pulse rounded-2xl bg-secondary" />
    </div>
  );
}
