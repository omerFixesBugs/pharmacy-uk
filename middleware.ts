import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { normaliseHost } from "@/lib/site-host";

/*
 * Storefront: rewrites /path to /<host>/path, so app/[host]/ renders the site
 * that owns the visitor's domain (lib/site.ts). No database call here; pages
 * resolve the host and stay statically cached per site.
 *
 * /admin: guarded below. It does two things:
 *  1. Refreshes the Supabase session cookie (access tokens last ~1h).
 *  2. Sends anyone who isn't a signed-in admin to /admin/login.
 *
 * This is the first lock, not the only one. Admin pages and Server Actions
 * check again with getAdmin(), and the database's RLS rejects non-admin writes.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = normaliseHost(request.headers.get("host"));
  if (!host) return new NextResponse("Bad host", { status: 400 });
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  // With ADMIN_HOST set (e.g. admin.theircompany.co.uk), the dashboard lives
  // only there: that host has no shop, and shop domains have no /admin.
  // Unset (local dev), /admin works on any host.
  if (ADMIN_HOST) {
    if (host === ADMIN_HOST && !isAdminPath) return NextResponse.redirect(new URL("/admin", request.url));
    if (host !== ADMIN_HOST && isAdminPath) return rewriteToSite(request, host); // → the site's 404 page
  }
  return isAdminPath ? guardAdmin(request) : rewriteToSite(request, host);
}

const ADMIN_HOST = normaliseHost(process.env.ADMIN_HOST);

function rewriteToSite(request: NextRequest, host: string) {
  const url = request.nextUrl.clone();
  url.pathname = `/${host}${request.nextUrl.pathname}`;
  return NextResponse.rewrite(url);
}

async function guardAdmin(request: NextRequest) {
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

// Everything except Next's own assets and static files from public/ and app/icon.svg.
// robots.txt and sitemap.xml are per site, so they ARE rewritten.
export const config = {
  matcher: ["/((?!_next/|api/|favicon\\.ico|icon\\.svg|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?)$).*)"],
};
