import type { SiteContact } from "@/lib/site";
import { enquiryText, whatsappHref } from "@/lib/whatsapp";

/**
 * Floating WhatsApp button. Zero client JS: a plain link with CSS motion.
 * Renders nothing until the site has a WhatsApp number (dashboard settings).
 *
 * How the product message reaches it: the root layout renders the generic
 * button on every page. The product page renders a second one with
 * `productName`, and one CSS rule in globals.css (body:has(...)) hides the
 * generic one while a product button is on the page. The DOM always reflects
 * the current page, so client-side navigation switches back automatically.
 * No context, no client state.
 */
export function WhatsAppButton({ site, productName }: { site: SiteContact; productName?: string }) {
  if (!site.whatsappNumber) return null;

  return (
    <a
      href={whatsappHref(site, enquiryText(site, productName))}
      target="_blank"
      rel="noopener noreferrer"
      data-whatsapp={productName ? "product" : "global"}
      aria-label={
        productName
          ? `Ask about ${productName} on WhatsApp (opens in a new tab)`
          : "Chat with us on WhatsApp (opens in a new tab)"
      }
      // Safe-area insets keep it clear of the iPhone home indicator.
      className="group fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-50 inline-flex items-center gap-2 rounded-full bg-[#25D366] p-3.5 text-white shadow-lifted transition-all duration-300 ease-smooth animate-in fade-in slide-in-from-bottom-4 fill-mode-both [animation-delay:800ms] hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 md:px-5"
    >
      <WhatsAppIcon className="size-6 shrink-0" />
      {/* Label on larger screens; icon only on mobile to save space. */}
      <span className="hidden text-sm font-semibold md:inline">Chat with us</span>
    </a>
  );
}

/** Inline, full-width enquiry button for the product page's buy box. */
export function WhatsAppEnquiry({ site, productName, outOfStock }: { site: SiteContact; productName: string; outOfStock: boolean }) {
  if (!site.whatsappNumber) return null;

  return (
    <a
      href={whatsappHref(site, enquiryText(site, productName))}
      target="_blank"
      rel="noopener noreferrer"
      // Secondary action: "Add to cart" is the primary button beside it.
      className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border bg-background px-5 text-base font-semibold text-foreground transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:border-primary/30 hover:bg-accent hover:text-primary active:translate-y-0"
    >
      <WhatsAppIcon className="size-5 text-[#1da851]" />
      {outOfStock ? "Ask about restock" : "Ask on WhatsApp"}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.38 9.38 0 0 1 2.76 6.68c0 5.2-4.24 9.43-9.45 9.43m8.04-17.47A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.3 11.3 0 0 0 5.36 1.37h.01c6.27 0 11.37-5.1 11.37-11.37 0-3.04-1.18-5.9-3.33-8.04" />
    </svg>
  );
}
