export const REDIRECT_AFTER_LOGIN_COOKIE = "timeecho_redirect_after_login";
const DEFAULT_AUTHENTICATED_PATH = "/dashboard";

const DISALLOWED_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/check_email",
  "/api",
];

export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
): string | null {
  if (!rawPath) return null;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;

  const lower = trimmed.toLowerCase();
  if (
    DISALLOWED_PREFIXES.some(
      (prefix) =>
        lower === prefix ||
        lower.startsWith(`${prefix}/`) ||
        lower.startsWith(`${prefix}?`),
    )
  ) {
    return null;
  }

  return trimmed;
}

export function setPostLoginRedirectCookie(path: string): void {
  if (typeof document === "undefined") return;
  const safe = sanitizeRedirectPath(path);
  if (!safe) return;
  document.cookie = `${REDIRECT_AFTER_LOGIN_COOKIE}=${encodeURIComponent(safe)}; path=/; max-age=900; SameSite=Lax`;
}

export function readPostLoginRedirectCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${REDIRECT_AFTER_LOGIN_COOKIE}=`));
  if (!match) return null;
  try {
    const decoded = decodeURIComponent(match.split("=").slice(1).join("="));
    return sanitizeRedirectPath(decoded);
  } catch {
    return null;
  }
}

export function clearPostLoginRedirectCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${REDIRECT_AFTER_LOGIN_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

export function consumePostLoginRedirect(): string {
  if (typeof window !== "undefined") {
    const nextParam = sanitizeRedirectPath(
      new URLSearchParams(window.location.search).get("next"),
    );
    const cookiePath = readPostLoginRedirectCookie();
    clearPostLoginRedirectCookie();
    if (nextParam) return nextParam;
    if (cookiePath) return cookiePath;
  }
  return DEFAULT_AUTHENTICATED_PATH;
}
