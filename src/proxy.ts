import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/register"];

/** Refreshes the Supabase session cookie and sends logged-out users to /login. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getClaims verifies the token locally with the project's public signing
  // key (ES256), so unlike getUser it costs no Auth round trip per request.
  // It still refreshes an expired token, writing the new cookie via setAll.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;
  const isPublic = PUBLIC_PATHS.some((p) =>
    request.nextUrl.pathname.startsWith(p),
  );
  if (!user && !isPublic)
    return NextResponse.redirect(new URL("/login", request.url));
  if (user && isPublic)
    return NextResponse.redirect(new URL("/dashboard", request.url));
  return response;
}

export const config = {
  // Skip static files, images, and the phone's endpoint (it checks its own token).
  matcher: [
    "/((?!api/notifications$|api/emails$|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
