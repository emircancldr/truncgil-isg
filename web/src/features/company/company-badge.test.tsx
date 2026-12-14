import { getGetCompanyQueryKey } from "@isg/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "../../../messages/tr.json";
import { CompanyBadge } from "./company-badge";

const badge = (client: QueryClient) => (
  <NextIntlClientProvider locale="tr" messages={messages} timeZone="Europe/Istanbul">
    <QueryClientProvider client={client}>
      <CompanyBadge />
    </QueryClientProvider>
  </NextIntlClientProvider>
);

afterEach(() => document.body.replaceChildren());

describe("CompanyBadge", () => {
  it("takes over the server's HTML when the company is already known by then", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(badge(new QueryClient()));

    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    client.setQueryData(getGetCompanyQueryKey(), {
      data: { name: "Örnek Çelik", logoVersion: 17 },
    });
    const mismatch = vi.fn();
    const root = await act(async () =>
      hydrateRoot(host, badge(client), { onRecoverableError: mismatch }),
    );

    expect(mismatch).not.toHaveBeenCalled();
    expect(screen.getByText("Örnek Çelik")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("src")).toMatch(/v=17$/);
    act(() => root.unmount());
  });
});
