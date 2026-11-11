import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/*
 * Guards /admin. Runs only on /admin routes (see `matcher`), so storefront
 * pages are untouched and stay statically cached.
 *
 * It does two things:
 *  1. Refreshes the Supabase session cookie (access tokens last ~1h).
 *  2. Sends anyone who isn't a signed-in admin to /admin/login.
 *
 * This is the first lock, not the only one. Admin pages and Server Actions
 * check again with getAdmin(), and the database's RLS rejects non-admin writes.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Verified with Supabase Auth, not just decoded from the cookie.
  const { data } = await supabase.auth.getUser();
  const admin = data.user?.app_metadata?.role === "admin";
  const onLogin = request.nextUrl.pathname === "/admin/login";

  if (!admin && !onLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = data.user ? "?error=forbidden" : "";
    return NextResponse.redirect(url);
  }
  if (admin && onLogin) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
