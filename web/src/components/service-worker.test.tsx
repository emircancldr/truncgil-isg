import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ServiceWorker } from "./service-worker";

const reload = vi.fn();
const deleteCache = vi.fn(async () => true);

function stubBrowser(registrations: { unregister: () => Promise<boolean> }[]) {
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { getRegistrations: async () => registrations, register: vi.fn() },
  });
  vi.stubGlobal("caches", { keys: async () => ["pages-v1"], delete: deleteCache });
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...window.location, reload },
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("ServiceWorker outside production", () => {
  it("removes a worker left by a production run, with its caches, and reloads", async () => {
    const unregister = vi.fn(async () => true);
    stubBrowser([{ unregister }]);

    render(<ServiceWorker />);

    await waitFor(() => expect(reload).toHaveBeenCalledOnce());
    expect(unregister).toHaveBeenCalled();
    expect(deleteCache).toHaveBeenCalledWith("pages-v1");
  });

  it("does nothing when no worker is registered", async () => {
    stubBrowser([]);

    render(<ServiceWorker />);

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(reload).not.toHaveBeenCalled();
    expect(deleteCache).not.toHaveBeenCalled();
  });
});
