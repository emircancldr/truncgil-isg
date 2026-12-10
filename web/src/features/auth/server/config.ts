// Server code (proxy and route handlers); never import from a client component.
/** Server-side settings, from the environment (see web/.env.example). */
export const config = {
  /** Where the Spring API listens, as seen from the web server. */
  apiOrigin: (process.env.API_ORIGIN ?? "http://localhost:8080").replace(/\/+$/, ""),
  /** Secure cookies need HTTPS; local `next dev` runs on plain HTTP. */
  secureCookies: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === "true"
    : process.env.NODE_ENV === "production",
};
