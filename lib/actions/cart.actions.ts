"use server";

import { PRODUCT_SUMMARY, type ProductSummary } from "@/lib/actions/product.actions";
import { supabase } from "@/lib/supabase";

/*
 * This one IS a real Server Action ("use server"): the cart page is a client
 * component and needs to ask the server for live prices. Treat every argument
 * as untrusted, since anyone can POST to this endpoint.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SITE_ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_CART_LINES = 50;

/** Current name, price and stock for the given product ids. Unknown ids are simply absent. */
export async function getCartProducts(siteId: unknown, ids: unknown): Promise<ProductSummary[]> {
  if (typeof siteId !== "string" || !SITE_ID_RE.test(siteId) || !Array.isArray(ids)) return [];
  const valid = [
    ...new Set(ids.filter((id): id is string => typeof id === "string" && UUID_RE.test(id))),
  ].slice(0, MAX_CART_LINES);
  if (valid.length === 0) return [];

  const { data, error } = await supabase.from("products").select(PRODUCT_SUMMARY).eq("site", siteId).in("id", valid);
  if (error) throw new Error(`getCartProducts: ${error.message}`);
  return (data ?? []) as ProductSummary[];
}
