import { NextRequest, NextResponse } from "next/server";
import { backendFetch, BackendClientError } from "@/lib/server/backend-client";
import { setAuthCookie } from "@/lib/server/api-response";
import { buildPublicUrl } from "@/lib/server/public-origin";
import {
  REDIRECT_AFTER_LOGIN_COOKIE,
  sanitizeRedirectPath,
} from "@/lib/authRedirect";

interface OAuthCallbackResponse {
  data?: {
    purpose?: string;
    provider?: string;
    token?: string;
    email?: string;
    userId?: string;
    linked?: boolean;
  };
  purpose?: string;
  provider?: string;
  token?: string;
  email?: string;
  userId?: string;
  linked?: boolean;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  const { provider } = await context.params;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const providerError = request.nextUrl.searchParams.get("error");

  if (providerError || !code || !state) {
    return NextResponse.redirect(
      buildPublicUrl("/login?error=oauth_failed", request),
    );
  }

  try {
    const backendRes = await backendFetch<OAuthCallbackResponse>(
      "/oauth_callbacks",
      {
        method: "POST",
        body: { provider, code, state },
      },
    );

    const payload = backendRes.data?.data || backendRes.data;

    if (payload?.purpose === "link") {
      return NextResponse.redirect(
        buildPublicUrl(
          `/settings?linked=${encodeURIComponent(provider)}`,
          request,
        ),
      );
    }

    const rawRedirectCookie = request.cookies.get(
      REDIRECT_AFTER_LOGIN_COOKIE,
    )?.value;
    let decodedRedirectCookie: string | undefined;
    if (rawRedirectCookie) {
      try {
        decodedRedirectCookie = decodeURIComponent(rawRedirectCookie);
      } catch {
        decodedRedirectCookie = rawRedirectCookie;
      }
    }
    const redirectAfterLogin =
      sanitizeRedirectPath(decodedRedirectCookie) || "/dashboard";
    const response = NextResponse.redirect(
      buildPublicUrl(redirectAfterLogin, request),
    );
    response.cookies.set(REDIRECT_AFTER_LOGIN_COOKIE, "", {
      path: "/",
      maxAge: 0,
      sameSite: "lax",
    });
    if (payload?.token) {
      setAuthCookie(response, payload.token);
    }
    return response;
  } catch (err) {
    const errorCode =
      err instanceof BackendClientError ? err.code : "oauth_failed";
    return NextResponse.redirect(
      buildPublicUrl(`/login?error=${encodeURIComponent(errorCode)}`, request),
    );
  }
}
