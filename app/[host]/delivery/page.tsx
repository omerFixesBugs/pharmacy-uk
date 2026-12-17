import { requireSite } from "@/lib/site";
import { LegalPage, legalMetadata, type LegalSection } from "@/components/legal-page";

export const metadata = legalMetadata("Delivery Information", "/delivery");

// Placeholder copy. Replace with the client's approved text.
const sections: LegalSection[] = [
  { heading: "Where we deliver", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Delivery options and costs", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."], list: ["[Placeholder] Standard delivery: timescale and price.", "[Placeholder] Express delivery: timescale and price.", "[Placeholder] Free delivery threshold, if any."] },
  { heading: "Dispatch times", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Discreet packaging", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Problems with your delivery", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
];

export default async function DeliveryPage({ params }: { params: Promise<{ host: string }> }) {
  const site = await requireSite(params);
  return <LegalPage title="Delivery Information" sections={sections} siteUrl={site.url} />;
}
