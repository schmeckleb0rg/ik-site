import { auth } from "./auth";
import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export default auth(async (req) => {
  const response = NextResponse.next({ request: req });
  const isLoggedIn = !!req.auth;
  const pathname = req.nextUrl.pathname;
  const isPortal = pathname.startsWith("/portal");
  const isLoginPage = pathname === "/login";
  const isApiAuth = pathname.startsWith("/api/auth");
  const isAdmin = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");

  // Refresh Supabase auth token on admin routes
  if (isAdmin) {
    try {
      const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll: () => req.cookies.getAll(),
            setAll: (cookiesToSet) => {
              cookiesToSet.forEach(({ name, value, options }) => {
                response.cookies.set(name, value, options);
              });
            },
          },
        }
      );
      await supabase.auth.getUser();
    } catch {}
  }

  if (isApiAuth) return NextResponse.next();
  if (isLoginPage) {
    if (isLoggedIn) return NextResponse.redirect(new URL("/portal", req.url));
    return NextResponse.next();
  }
  if (isPortal && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return response;
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|portfolio\\.html).*)"],
};
