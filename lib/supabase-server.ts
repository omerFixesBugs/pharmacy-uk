import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";

/*
 * Cookie-aware Supabase client for the admin area ONLY.
 *
 * It reads the signed-in user's session from cookies, so its queries run as
 * that user and RLS applies `is_admin()` to every write. Reading cookies makes
 * a page dynamic, so storefront pages keep using the cookie-free client in
 * lib/supabase.ts (keeps ISR/static caching).
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server Components can't set cookies. Safe to ignore: middleware
            // refreshes the session on every /admin request.
          }
        },
      },
    },
  );
}

/**
 * Admin = app_metadata.role === "admin". app_metadata can only be changed with
 * the service-role key, never by the user (see supabase/schema.sql), and it is
 * the same claim the database's is_admin() checks.
 */
export const isAdmin = (user: User | null) => user?.app_metadata?.role === "admin";

/**
 * The signed-in admin, or null. getUser() asks Supabase Auth to verify the
 * token (getSession() would trust the cookie blindly). Call this in every
 * admin page and Server Action. Middleware alone is not enough, because Server
 * Actions are public POST endpoints.
 */
export async function getAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return isAdmin(data.user) ? { supabase, user: data.user! } : null;
}
