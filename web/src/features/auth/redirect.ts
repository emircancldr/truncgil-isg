/**
 * Where to go after signing in. Only paths inside this app are accepted, so a crafted
 * `?next=https://evil.example` or `//evil.example` link cannot send the user elsewhere.
 */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  try {
    const url = new URL(next, "http://app.invalid");
    if (url.origin !== "http://app.invalid" || url.pathname.startsWith("/api/")) {
      return fallback;
    }
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

/** Screens a signed-in user is sent to before anything else, in this order. */
export const PASSWORD_PATH = "/sifre-degistir";
export const KVKK_PATH = "/kvkk";
export const LOGIN_PATH = "/giris";
export const FORBIDDEN_PATH = "/yetkisiz";
