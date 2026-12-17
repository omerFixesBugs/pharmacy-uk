import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { requireSite, siteContact } from "@/lib/site";

// Personal, per-visitor page: keep it out of search results.
export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

export default async function CartPage({ params }: { params: Promise<{ host: string }> }) {
  const site = await requireSite(params);
  return (
    <div className="container py-8 md:py-12">
      <h1 className="text-3xl md:text-4xl">Your cart</h1>
      <CartView site={siteContact(site)} />
    </div>
  );
}
