import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement, ReactNode } from "react";

import messages from "../../../messages/tr.json";

/** Renders with the Turkish messages and a fresh query client, as the app shell does. */
export function renderWithApp(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NextIntlClientProvider locale="tr" messages={messages} timeZone="Europe/Istanbul">
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
  return { client, ...render(ui, { wrapper }) };
}

/**
 * Lets GlassDialog open under jsdom, which has neither `getAnimations` nor `:popover-open`, so
 * the pane would stay `display: none` and out of the accessibility tree. Call once per test file.
 */
export function allowDialogs() {
  Element.prototype.getAnimations ??= () => [];
  const style = document.createElement("style");
  style.textContent = "[popover] { display: block !important; }";
  document.head.append(style);
}
