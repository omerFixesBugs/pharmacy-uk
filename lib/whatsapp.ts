import type { SiteContact } from "@/lib/site";
import { formatGBP } from "@/lib/utils";

/** wa.me deep link that opens a chat with `text` pre-filled. */
export function whatsappHref(site: SiteContact, text: string) {
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

/** Product-specific enquiry on a product page, generic everywhere else. */
export function enquiryText(site: SiteContact, productName?: string) {
  return productName
    ? `Hi ${site.name}, I am interested in ${productName}. Is this available?`
    : `Hi ${site.name}, I have a question about a product on your website.`;
}

export type OrderLine = { name: string; quantity: number; price: number };

/** Integer pence avoids float drift (0.1 + 0.2) when summing money. */
export function subtotalPence(lines: OrderLine[]) {
  return lines.reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0);
}

/**
 * The cart as a neat WhatsApp message. Prices come from the database, never
 * from localStorage; the business still confirms the final total in the chat.
 */
export function orderText(site: SiteContact, lines: OrderLine[]) {
  const items = lines.map(
    (l, i) => `${i + 1}. ${l.name} × ${l.quantity} = ${formatGBP((Math.round(l.price * 100) * l.quantity) / 100)}`,
  );
  return [
    `Hi ${site.name}, I'd like to place an order:`,
    "",
    ...items,
    "",
    `Subtotal: ${formatGBP(subtotalPence(lines) / 100)}`,
    "",
    "Please confirm availability, delivery and the final total. Thank you!",
  ].join("\n");
}
