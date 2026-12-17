"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, ImageIcon, Loader2, TriangleAlert, Upload } from "lucide-react";
import { uploadImage, type ActionResult } from "@/lib/actions/admin.actions";
import type { AdminSite } from "@/lib/site";

/*
 * Shared admin building blocks (products + categories).
 */

/**
 * Calls a Server Action and never throws. In React 19 a promise that rejects
 * inside startTransition is re-thrown to the nearest error boundary, which
 * replaced the whole admin page with "Something went wrong" even when the
 * write had already succeeded (e.g. the request dropped while the revalidated
 * page was streaming back). Every admin mutation goes through here, so a
 * failure becomes an inline message instead.
 */
export async function runAction<T extends { ok: boolean }>(
  action: () => Promise<T>,
): Promise<T | { ok: false; error: string }> {
  try {
    return await action();
  } catch {
    return { ok: false, error: "Couldn't reach the server. Reload the page to check whether the change was saved." };
  }
}

/** Keeps a native <dialog> (focus trap, Esc, backdrop) in sync with `open`. */
export function useModal(open: boolean, onOpen?: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      onOpen?.();
      dialog.showModal();
    } else if (!open && dialog.open) dialog.close();
  }, [open]); // onOpen deliberately excluded: run only when `open` flips.
  return ref;
}

export const dialogClass =
  "w-[calc(100%-2rem)] rounded-2xl border bg-background text-foreground shadow-lifted backdrop:bg-foreground/40 backdrop:backdrop-blur-sm";

export const inputClass =
  "h-11 w-full rounded-xl border bg-background px-3.5 text-base font-normal text-foreground focus:shadow-soft disabled:opacity-60 md:text-sm";

export function Field({
  label,
  hint,
  className,
  ...input
}: { label: string; hint?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`grid content-start gap-1.5 text-sm font-medium ${className ?? ""}`}>
      {label}
      <input className={inputClass} {...input} />
      {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

/**
 * Image picker: upload a file (stored in Supabase Storage) or paste a link.
 * Submits as a normal input named `name`, so the save actions are unchanged.
 */
export function ImageField({
  site,
  name,
  label,
  folder,
  defaultValue,
  className,
}: {
  /** Which website's folder the upload goes into. */
  site: string;
  name: string;
  label: string;
  folder: "products" | "categories" | "site";
  defaultValue?: string | null;
  className?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [error, setError] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    const data = new FormData();
    data.set("file", file);
    data.set("folder", folder);
    data.set("site", site);
    startUpload(async () => {
      const result = await runAction(() => uploadImage(data));
      if (result.ok) setUrl(result.url);
      else setError(result.error);
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  return (
    <div className={`grid content-start gap-1.5 text-sm font-medium ${className ?? ""}`}>
      <span id={`${name}-label`}>{label}</span>
      <div className="flex items-start gap-4">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted">
          {url ? (
            // Plain <img>: a pasted link may not be optimisable yet.
            <img src={url} alt="" className="size-full object-contain p-1.5" />
          ) : (
            <ImageIcon aria-hidden className="size-6 text-muted-foreground/50" />
          )}
          {uploading && (
            <span className="absolute inset-0 flex items-center justify-center bg-background/80">
              <Loader2 aria-hidden className="size-5 animate-spin text-primary" />
            </span>
          )}
        </div>
        <div className="grid min-w-0 flex-1 gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-10 items-center gap-2 rounded-xl border bg-background px-4 text-sm font-semibold hover:bg-accent disabled:opacity-60"
            >
              <Upload aria-hidden className="size-4" />
              {uploading ? "Uploading…" : url ? "Replace image" : "Upload image"}
            </button>
            {url && !uploading && (
              <button
                type="button"
                onClick={() => setUrl("")}
                className="h-10 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-destructive"
              >
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            tabIndex={-1}
            aria-labelledby={`${name}-label`}
            onChange={(e) => upload(e.target.files?.[0])}
          />
          <input
            name={name}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="…or paste an image link"
            aria-labelledby={`${name}-label`}
            className={inputClass}
          />
          <span className={`text-xs font-normal ${error ? "text-destructive" : "text-muted-foreground"}`} role={error ? "alert" : undefined}>
            {error ?? "JPG, PNG, WebP or AVIF, up to 4 MB. Square images on a white background look best."}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Polite live region: screen readers announce saves and deletes. */
export function SuccessNotice({ children }: { children?: React.ReactNode }) {
  return (
    <div role="status" className="min-h-0">
      {children && (
        <p className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-success/20 bg-success-soft px-4 py-2.5 text-sm font-medium text-success">
          <CheckCircle2 aria-hidden className="size-4 shrink-0" />
          {children}
        </p>
      )}
    </div>
  );
}

/**
 * "Are you sure?" step before a permanent delete. `blocked` replaces the
 * confirm button with an explanation (e.g. a category that still has products).
 */
export function ConfirmDeleteDialog({
  open,
  title,
  children,
  confirmLabel,
  blocked,
  onConfirm,
  onClose,
  onDeleted,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  blocked?: boolean;
  onConfirm: () => Promise<ActionResult>;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const ref = useModal(open, () => setError(null));

  function confirm() {
    startTransition(async () => {
      const result = await runAction(onConfirm);
      if (!result.ok) return setError(result.error);
      onDeleted();
      onClose();
    });
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-description"
      className={`${dialogClass} max-w-md p-6`}
    >
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <TriangleAlert aria-hidden className="size-5" />
      </span>
      <h2 id="confirm-title" className="mt-4 text-lg">
        {title}
      </h2>
      <div id="confirm-description" className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {/* autoFocus: Enter on open cancels rather than deletes. */}
        <button type="button" autoFocus onClick={onClose} className="h-11 rounded-xl border px-5 text-sm font-semibold hover:bg-accent">
          {blocked ? "Got it" : "Cancel"}
        </button>
        {!blocked && (
          <button
            type="button"
            onClick={confirm}
            disabled={pending}
            className="h-11 rounded-xl bg-destructive px-5 text-sm font-semibold text-destructive-foreground shadow-soft transition-colors hover:bg-destructive/90 disabled:opacity-60"
          >
            {pending ? "Deleting…" : confirmLabel}
          </button>
        )}
      </div>
    </dialog>
  );
}

/**
 * Link to a page on the website being edited. The dashboard runs on its own
 * domain, so links must be absolute. Plain text until the site has a domain.
 */
export function StoreLink({ site, path, className, children }: { site: AdminSite; path: string; className?: string; children: React.ReactNode }) {
  if (!site.storeUrl) return <span className={className}>{children}</span>;
  return (
    <a href={`${site.storeUrl}${path}`} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}
