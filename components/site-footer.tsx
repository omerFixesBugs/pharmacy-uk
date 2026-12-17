import Link from "next/link";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import Image from "next/image";
import type { Site } from "@/lib/site";
import { enquiryText, whatsappHref } from "@/lib/whatsapp";

const footerColumns = (site: Site) => [
  {
    title: "Shop",
    items: [
      { label: "All categories", href: "/categories" },
      { label: "Search", href: "/search" },
      { label: "Your cart", href: "/cart" },
    ],
  },
  {
    title: "Help",
    items: [
      { label: "Delivery", href: "/delivery" },
      ...(site.whatsappNumber ? [{ label: "Contact us", href: whatsappHref(site, enquiryText(site)) }] : []),
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
];

const TODO = <span className="italic text-muted-foreground/80">To be added</span>;

/** Server Component: no JS shipped. */
export function SiteFooter({ site }: { site: Site }) {
  const COMPLIANCE = site.compliance;
  const LINKS = footerColumns(site);
  return (
    <footer data-storefront className="border-t bg-secondary/40">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.2fr_2fr] md:py-16">
        <div className="max-w-sm">
          <p className="text-lg font-bold tracking-tight text-primary">{site.name}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{site.description}</p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {LINKS.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-semibold text-foreground">{group.title}</h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                {group.items.map((item) => {
                  const external = item.href.startsWith("http");
                  return (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                        className="text-muted-foreground transition-colors duration-200 ease-smooth hover:text-primary"
                      >
                        {item.label}
                        {external && <span className="sr-only"> (opens WhatsApp)</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Regulatory compliance */}
      <section aria-labelledby="compliance-title" className="border-t">
        <div className="container grid gap-6 py-8 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
          <MhraLogoSlot compliance={COMPLIANCE} />
          <div>
            <h2 id="compliance-title" className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldCheck aria-hidden className="size-4 text-success" />
              Regulatory compliance
            </h2>
            <dl className="mt-3 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
              <Detail term="GPhC registration no.">{COMPLIANCE.gphcNumber ?? TODO}</Detail>
              <Detail term="Superintendent pharmacist">{COMPLIANCE.superintendent ?? TODO}</Detail>
              <Detail term="Registered address" wide>{COMPLIANCE.address ?? TODO}</Detail>
            </dl>
          </div>
        </div>
      </section>

      {/* Medical disclaimer + copyright */}
      <div className="border-t bg-secondary/60">
        <div className="container flex flex-col gap-2 py-6 text-xs leading-relaxed text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p className="flex items-start gap-2 font-medium text-foreground/80">
            <BadgeCheck aria-hidden className="mt-px size-4 shrink-0 text-primary" />
            {site.complianceComplete
              ? "This website operates in compliance with UK regulations. Medicines are supplied subject to pharmacist approval."
              : "Medicines are supplied subject to pharmacist approval."}
          </p>
          <p className="shrink-0">
            © {new Date().getFullYear()} {site.name}
          </p>
        </div>
      </div>
    </footer>
  );
}

/** Placeholder until the real MHRA logo (linked to the register entry) is added. */
function MhraLogoSlot({ compliance: COMPLIANCE }: { compliance: Site["compliance"] }) {
  const box = COMPLIANCE.mhraLogoUrl ? (
    // Plain-sized image: the MHRA logo must be shown unaltered.
    <Image src={COMPLIANCE.mhraLogoUrl} alt="MHRA registered online seller of medicines" width={160} height={80} unoptimized className="h-20 w-auto" />
  ) : (
    <span className="flex h-20 w-40 flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/25 bg-background text-center text-[11px] font-semibold uppercase leading-tight tracking-wide text-primary/60">
      MHRA
      <span className="mt-1 font-medium normal-case tracking-normal text-muted-foreground">distance-selling logo</span>
    </span>
  );
  return COMPLIANCE.mhraRegisterUrl ? (
    <a href={COMPLIANCE.mhraRegisterUrl} target="_blank" rel="noopener noreferrer" aria-label="Check our MHRA registration">
      {box}
    </a>
  ) : (
    box
  );
}

function Detail({ term, wide, children }: { term: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="inline text-muted-foreground">{term}: </dt>
      <dd className="inline font-medium text-foreground">{children}</dd>
    </div>
  );
}
