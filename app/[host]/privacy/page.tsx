import { requireSite } from "@/lib/site";
import { LegalPage, legalMetadata, type LegalSection } from "@/components/legal-page";

export const metadata = legalMetadata("Privacy Policy", "/privacy");

// Placeholder copy. Replace with the client's approved text.
const sections: LegalSection[] = [
  { heading: "Who we are", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Information we collect", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."], list: ["[Placeholder] Contact details you share on WhatsApp.", "[Placeholder] Order and health information needed to supply medicines safely.", "[Placeholder] Basic technical data, such as device and browser type."] },
  { heading: "How we use your information", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Legal basis (UK GDPR)", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "How long we keep it", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Your rights", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
  { heading: "Contact and complaints", paragraphs: ["[Placeholder] This section will contain the approved wording. It shows how a typical paragraph of legal text will look on the page, including line length and spacing."] },
];

export default async function PrivacyPage({ params }: { params: Promise<{ host: string }> }) {
  const site = await requireSite(params);
  return <LegalPage title="Privacy Policy" sections={sections} siteUrl={site.url} />;
}
