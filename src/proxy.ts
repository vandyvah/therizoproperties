import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * 1. Old internal pages retired for good (plan §4): 410 Gone so search engines drop them.
 *    Keep in sync with GONE_PATHS in src/lib/redirects.ts.
 * 2. Signed-in areas: refresh the Supabase session cookie. Every page and action still
 *    checks the user itself (src/lib/auth.ts); this only keeps the session fresh.
 */
const GONE = new Set(["/style-guide", "/seo-health", "/status"]);

export async function proxy(request: NextRequest) {
  if (GONE.has(request.nextUrl.pathname)) {
    return new NextResponse("This page has been permanently removed.", {
      status: 410,
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
    });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    "/style-guide",
    "/seo-health",
    "/status",
    "/account/:path*",
    "/command-center/:path*",
    "/sign-in",
    "/sign-up",
    "/auth/:path*",
  ],
};
