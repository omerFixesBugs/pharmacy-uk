"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteSite } from "@/lib/actions/admin.actions";
import { ConfirmDeleteDialog } from "@/components/admin/ui";
import type { AdminSite } from "@/lib/site";

/** Danger zone on the settings tab. Only an empty website can be deleted. */
export function DeleteSiteButton({ site, categoryCount }: { site: AdminSite; categoryCount: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const blocked = categoryCount > 0;

  return (
    <section className="rounded-2xl border border-destructive/20 bg-background p-6">
      <h2 className="text-lg">Delete website</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Removes the website and disconnects its domain. Only possible once it has no products or categories.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-destructive/30 px-4 text-sm font-semibold text-destructive hover:bg-destructive/5"
      >
        <Trash2 aria-hidden className="size-4" /> Delete {site.name}
      </button>

      <ConfirmDeleteDialog
        open={open}
        title={`Delete ${site.name}?`}
        confirmLabel="Delete website"
        blocked={blocked}
        onConfirm={() => deleteSite(site.id)}
        onClose={() => setOpen(false)}
        onDeleted={() => router.push("/admin")}
      >
        {blocked ? (
          <p>
            This website still has {categoryCount} {categoryCount === 1 ? "category" : "categories"}. Delete its products and
            categories first.
          </p>
        ) : (
          <p>The website goes offline straight away and its domain is disconnected. This can&apos;t be undone.</p>
        )}
      </ConfirmDeleteDialog>
    </section>
  );
}
