import Link from "next/link";
import { ChevronDown, ExternalLink, LayoutGrid, LogOut, Plus } from "lucide-react";
import { signOut } from "@/lib/actions/admin.actions";
import type { AdminSite } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Dashboard top bar with the website switcher. The switcher is a native
 * <details> menu of plain links: no client JS, works with the keyboard.
 */
export function AdminHeader({
  sites,
  current,
  children,
}: {
  sites: { id: string; name: string }[];
  current?: AdminSite;
  /** Tab navigation for the current site, rendered under the bar. */
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b bg-background">
      <div className="container flex h-16 items-center gap-3">
        <Link href="/admin" className="inline-flex items-center gap-2 font-display font-bold tracking-tight text-primary">
          <LayoutGrid aria-hidden className="size-5" />
          <span className="hidden sm:inline">Dashboard</span>
        </Link>

        {current && (
          <details className="group relative">
            <summary className="flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold hover:bg-accent [&::-webkit-details-marker]:hidden">
              <span className="max-w-[40vw] truncate">{current.name}</span>
              <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              <span className="sr-only">Switch website</span>
            </summary>
            <div className="absolute left-0 z-30 mt-2 w-64 rounded-2xl border bg-background p-1.5 shadow-lifted">
              <ul className="max-h-[60dvh] overflow-y-auto">
                {sites.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/admin/${s.id}`}
                      aria-current={s.id === current.id ? "page" : undefined}
                      className={cn(
                        "block truncate rounded-xl px-3 py-2 text-sm hover:bg-accent",
                        s.id === current.id && "font-semibold text-primary",
                      )}
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/admin/new" className="mt-1 flex items-center gap-2 rounded-xl border-t px-3 py-2 text-sm font-semibold text-primary hover:bg-accent">
                <Plus aria-hidden className="size-4" /> Add website
              </Link>
            </div>
          </details>
        )}

        <div className="ml-auto flex items-center gap-1">
          {current?.storeUrl && (
            <a
              href={current.storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-primary sm:inline-flex"
            >
              View website <ExternalLink aria-hidden className="size-3.5" />
            </a>
          )}
          <form action={signOut}>
            <button className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-primary">
              <LogOut aria-hidden className="size-4" /> Sign out
            </button>
          </form>
        </div>
      </div>
      {children}
    </header>
  );
}
