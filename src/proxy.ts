import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildPublicUrl } from "@/lib/server/public-origin";
import {
  REDIRECT_AFTER_LOGIN_COOKIE,
  sanitizeRedirectPath,
} from "@/lib/authRedirect";

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/check_email",
  "/about",
  "/terms",
  "/privacy",
  "/special-dates",
  "/letters/success",
  "/letters/shared",
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (publicPath) =>
      pathname === publicPath ||
      (publicPath !== "/" && pathname.startsWith(`${publicPath}/`)),
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get("timeecho_session_token")?.value;

  if (!isPublicPath(pathname) && !sessionToken) {
    const requestedPath = sanitizeRedirectPath(
      `${pathname}${request.nextUrl.search || ""}`,
    );
    const loginPath = requestedPath
      ? `/login?next=${encodeURIComponent(requestedPath)}`
      : "/login";
    const loginUrl = buildPublicUrl(loginPath, request);
    const redirectResponse = NextResponse.redirect(loginUrl);
    if (requestedPath) {
      redirectResponse.cookies.set(REDIRECT_AFTER_LOGIN_COOKIE, requestedPath, {
        path: "/",
        maxAge: 900,
        sameSite: "lax",
      });
    }
    return redirectResponse;
  }

  const queryLocale = request.nextUrl.searchParams.get("locale");
  const cookieLocale =
    request.cookies.get("timeecho_locale")?.value ||
    request.cookies.get("NEXT_LOCALE")?.value;

  let locale = "es";
  if (queryLocale === "en" || queryLocale === "es") {
    locale = queryLocale;
  } else if (cookieLocale === "en" || cookieLocale === "es") {
    locale = cookieLocale;
  } else {
    const acceptLanguage = request.headers.get("accept-language") || "";
    if (acceptLanguage.toLowerCase().startsWith("en")) {
      locale = "en";
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-locale", locale);
  requestHeaders.set("x-pathname", pathname);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("x-locale", locale);

  if (
    queryLocale === "en" ||
    queryLocale === "es" ||
    !request.cookies.has("timeecho_locale")
  ) {
    response.cookies.set("timeecho_locale", locale, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|apple-touch-icon.png|.*\\..*).*)",
  ],
};
