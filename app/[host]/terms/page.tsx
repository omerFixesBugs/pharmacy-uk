import { requireSite } from "@/lib/site";
import { LegalPage, legalMetadata, type LegalSection } from "@/components/legal-page";

export const metadata = legalMetadata("Terms & Conditions", "/terms");

// Placeholder copy. Replace with the client's approved text.
const sections: LegalSection[] = [
  { heading: "About us", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Ordering medicines", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing.", "[Placeholder] Orders are confirmed by our pharmacist over WhatsApp before supply."] },
  { heading: "Pharmacist approval and quantity limits", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."], list: ["[Placeholder] Limit of 3 packs per product per order.", "[Placeholder] Orders may be declined on professional grounds.", "[Placeholder] Some medicines require a consultation."] },
  { heading: "Pricing and payment", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Returns and refunds", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Liability", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Governing law", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
];

export default async function TermsPage({ params }: { params: Promise<{ host: string }> }) {
  const site = await requireSite(params);
  return <LegalPage title="Terms & Conditions" sections={sections} siteUrl={site.url} />;
}
