"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSite, updateSite } from "@/lib/actions/admin.actions";
import { Field, ImageField, inputClass, runAction, SuccessNotice } from "@/components/admin/ui";

export type EditableSite = {
  id: string;
  name: string;
  domain: string | null;
  description: string;
  whatsapp_number: string;
  gphc_number: string | null;
  superintendent: string | null;
  registered_address: string | null;
  mhra_register_url: string | null;
  mhra_logo_url: string | null;
  google_site_verification: string | null;
};

/**
 * Add-website and website-settings form. `site` = null means "add new".
 * onSubmit (not <form action>) so typed values survive a failed save.
 */
export function SiteForm({ site }: { site: EditableSite | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const editing = site !== null;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await runAction(() => (editing ? updateSite(site.id, formData) : createSite(formData)));
      if (!result.ok) return setError(result.error);
      if (editing) {
        setSaved(true);
        router.refresh(); // domain status and header pick up the change
      } else {
        // Straight to its settings, where the DNS steps for the domain are shown.
        router.push(`/admin/${result.id}?tab=settings`);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      <fieldset disabled={pending} className="grid gap-6">
        <Section title="Website" intro="How the website introduces itself in Google results and on the page.">
          <Field label="Website name" name="name" required maxLength={80} defaultValue={site?.name} placeholder="CarePoint Pharmacy" />
          {editing ? (
            <Field label="Site ID" defaultValue={site.id} readOnly hint="Fixed once created." />
          ) : (
            <Field
              label="Site ID"
              name="id"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={40}
              placeholder="carepoint"
              hint="Optional. Made from the name. Can't be changed later."
            />
          )}
          <Field
            label="Domain"
            name="domain"
            defaultValue={site?.domain ?? ""}
            placeholder="www.example.co.uk"
            hint="Leave empty until the domain is bought. No https://."
            className="sm:col-span-2"
          />
          <label className="grid content-start gap-1.5 text-sm font-medium sm:col-span-2">
            Description
            <textarea
              name="description"
              rows={2}
              maxLength={300}
              defaultValue={site?.description ?? ""}
              className={`${inputClass} h-auto py-2.5`}
            />
            <span className="text-xs font-normal text-muted-foreground">
              Shown in Google results and when the site is shared. Aim for 120–160 characters.
            </span>
          </label>
          <Field
            label="WhatsApp number"
            name="whatsapp_number"
            inputMode="tel"
            defaultValue={site?.whatsapp_number ?? ""}
            placeholder="447700900123"
            hint="Country code first, no + or spaces. Orders go here."
          />
          <Field
            label="Google Search Console code"
            name="google_site_verification"
            defaultValue={site?.google_site_verification ?? ""}
            hint='Search Console → HTML tag → paste only the content="…" value.'
          />
        </Section>

        <Section
          title="UK regulatory details"
          intro="Shown in the footer. UK law requires these before the site sells medicines. Empty fields show “To be added”."
        >
          <Field label="GPhC registration number" name="gphc_number" maxLength={20} defaultValue={site?.gphc_number ?? ""} />
          <Field
            label="Superintendent pharmacist"
            name="superintendent"
            maxLength={120}
            defaultValue={site?.superintendent ?? ""}
            placeholder="Full Name (GPhC 2xxxxxx)"
          />
          <Field
            label="Registered address"
            name="registered_address"
            maxLength={300}
            defaultValue={site?.registered_address ?? ""}
            className="sm:col-span-2"
          />
          <Field
            label="MHRA register link"
            name="mhra_register_url"
            type="url"
            defaultValue={site?.mhra_register_url ?? ""}
            placeholder="https://"
            hint="The business's entry on the MHRA online sellers register."
            className="sm:col-span-2"
          />
          {/* Uploads need a site folder, so the logo can be added once the site exists. */}
          {editing && (
            <ImageField
              site={site.id}
              label="MHRA distance-selling logo"
              name="mhra_logo_url"
              folder="site"
              defaultValue={site.mhra_logo_url}
              className="sm:col-span-2"
            />
          )}
        </Section>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        {error && (
          <p role="alert" className="text-sm text-destructive sm:mr-auto">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {pending ? "Saving…" : editing ? "Save changes" : "Create website"}
        </button>
      </div>
      <SuccessNotice>{saved && "Changes saved. The website shows them within a minute."}</SuccessNotice>
    </form>
  );
}

function Section({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-background p-6 shadow-soft">
      <h2 className="text-lg">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{intro}</p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
