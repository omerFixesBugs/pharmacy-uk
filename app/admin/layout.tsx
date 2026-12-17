import type { Metadata } from "next";

// Never index or cache the admin area.
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

/** The dashboard. The storefront header and footer live in app/[host]/layout.tsx, so none show here. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-muted">
      {children}
    </div>
  );
}
