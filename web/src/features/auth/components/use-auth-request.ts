"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

/**
 * Posts a form to one of the web app's auth routes and turns API error codes into Turkish
 * messages. On success the browser loads the returned page in full, so every server component
 * renders with the new session cookies.
 */
export function useAuthRequest(url: string) {
  const t = useTranslations("auth.errors");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(body: Record<string, unknown>) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as {
        redirectTo?: string;
        code?: string;
      };
      if (response.ok && data.redirectTo) {
        window.location.assign(data.redirectTo);
        return;
      }
      setError(data.code && t.has(data.code) ? t(data.code) : t("generic"));
    } catch {
      setError(t("network"));
    }
    setPending(false);
  }

  return { submit, pending, error };
}
