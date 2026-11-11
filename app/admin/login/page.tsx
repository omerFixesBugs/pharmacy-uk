import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in" };

type Props = { searchParams: Promise<{ error?: string }> };

export default async function AdminLoginPage({ searchParams }: Props) {
  const { error } = await searchParams;

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border bg-background p-8 shadow-soft">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
          <ShieldCheck aria-hidden className="size-5" />
        </span>
        <h1 className="mt-5 text-2xl">Admin sign in</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{site.name} staff only.</p>
        <div className="mt-6">
          <LoginForm initialError={error === "forbidden" ? "This account doesn't have admin access." : undefined} />
        </div>
      </div>
    </div>
  );
}
