import type { Metadata } from "next";
import { FileClock } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";

export type LegalSection = { heading: string; paragraphs: string[]; list?: string[] };

/**
 * Placeholder metadata: noindex until the real, approved text replaces the
 * placeholder copy, so Google never indexes the draft wording.
 */
export function legalMetadata(title: string, path: string): Metadata {
  return {
    title,
    alternates: { canonical: path },
    robots: { index: false, follow: true },
  };
}

/**
 * Shared layout for Terms, Privacy and Delivery. Replace the `sections` passed
 * in by each page with the client's approved text, then delete the notice and
 * the noindex in legalMetadata.
 */
export function LegalPage({ title, sections, siteUrl }: { title: string; sections: LegalSection[]; siteUrl: string }) {
  return (
    <div className="container max-w-3xl py-8 md:py-12">
      <Breadcrumbs siteUrl={siteUrl} items={[{ name: "Home", href: "/" }, { name: title }]} />

      <article className="mt-6">
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: pending approval</p>

        <div
          role="note"
          className="mt-8 flex gap-4 rounded-2xl border border-amber-300/70 bg-amber-50 p-5 text-amber-950 shadow-soft"
        >
          <FileClock aria-hidden className="mt-0.5 size-6 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Draft document</p>
            <p className="mt-1 text-sm leading-relaxed">
              Legal documentation is pending final client approval and regulatory review.
            </p>
          </div>
        </div>

        <nav aria-label="On this page" className="mt-10 rounded-2xl border bg-muted p-5">
          <p className="text-sm font-semibold">On this page</p>
          <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.heading}>
                <a href={`#section-${i + 1}`} className="text-muted-foreground hover:text-primary">
                  {i + 1}. {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {sections.map((s, i) => (
          <section key={s.heading} id={`section-${i + 1}`} className="mt-10 scroll-mt-28">
            <h2 className="text-xl md:text-2xl">
              <span className="mr-2 text-primary">{i + 1}.</span>
              {s.heading}
            </h2>
            {s.paragraphs.map((p) => (
              <p key={p} className="mt-4 leading-relaxed text-muted-foreground">
                {p}
              </p>
            ))}
            {s.list && (
              <ul className="mt-4 list-disc space-y-2 pl-6 leading-relaxed text-muted-foreground marker:text-primary">
                {s.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </div>
  );
}
