import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { SiteForm } from "@/components/admin/site-form";
import { getAdmin } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Add website" };

export default async function NewSitePage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const { data: sites } = await admin.supabase.from("sites").select("id, name").order("name");

  return (
    <>
      <AdminHeader sites={sites ?? []} />
      <div className="container py-8 md:py-10">
        <div className="mx-auto grid max-w-3xl gap-6">
          <div>
            <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
              <ArrowLeft aria-hidden className="size-4" /> All websites
            </Link>
            <h1 className="mt-3 text-2xl md:text-3xl">Add a website</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Fill in what you know now; everything can be changed later. Next you&apos;ll add its categories and products.
            </p>
          </div>
          <SiteForm site={null} />
        </div>
      </div>
    </>
  );
}
