import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { DownloadButton, downloadErrorKey, fileNameFrom } from "./download";

describe("fileNameFrom", () => {
  it("reads the plain and the encoded name", () => {
    expect(fileNameFrom('attachment; filename="is-emirleri-2026-12-12.xlsx"', "x")).toBe(
      "is-emirleri-2026-12-12.xlsx",
    );
    expect(
      fileNameFrom(
        "attachment; filename=\"a.pdf\"; filename*=UTF-8''%C4%B0E-2026-000001-kapan%C4%B1%C5%9F.pdf",
        "x",
      ),
    ).toBe("İE-2026-000001-kapanış.pdf");
  });

  it("falls back without a name", () => {
    expect(fileNameFrom(null, "is-emirleri.xlsx")).toBe("is-emirleri.xlsx");
    expect(fileNameFrom("attachment", "is-emirleri.xlsx")).toBe("is-emirleri.xlsx");
  });
});

describe("downloadErrorKey", () => {
  it("tells a too large list from a refusal and a lost connection", () => {
    expect(downloadErrorKey(new ApiError(422, { code: "EXPORT_TOO_LARGE" }))).toBe("tooLarge");
    expect(downloadErrorKey(new ApiError(403, {}))).toBe("denied");
    expect(downloadErrorKey(new ApiError(404, {}))).toBe("denied");
    expect(downloadErrorKey(new ApiError(500, {}))).toBe("failed");
    expect(downloadErrorKey(new TypeError("Load failed"))).toBe("network");
  });
});

describe("DownloadButton", () => {
  const fetchMock = vi.fn();
  let saved: { href: string; download: string } | null = null;

  beforeEach(() => {
    saved = null;
    vi.stubGlobal("fetch", fetchMock);
    URL.createObjectURL = vi.fn(() => "blob:file");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved = { href: this.getAttribute("href") ?? "", download: this.download };
    });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it("downloads the file through the BFF under the name the API gives", async () => {
    fetchMock.mockResolvedValue(
      new Response(new Blob(["xlsx"]), {
        status: 200,
        headers: { "Content-Disposition": 'attachment; filename="is-emirleri-2026-12-12.xlsx"' },
      }),
    );
    renderWithApp(
      <DownloadButton
        kind="xlsx"
        label="Excel indir"
        path="/api/v1/exports/work-orders.xlsx?unitId=u1"
        fallbackName="is-emirleri.xlsx"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excel indir" }));

    await waitFor(() =>
      expect(saved).toEqual({ href: "blob:file", download: "is-emirleri-2026-12-12.xlsx" }),
    );
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/bff/exports/work-orders.xlsx?unitId=u1");
    expect(new Headers(init.headers).get("Accept")).toContain("spreadsheetml");
    expect(screen.getByRole("button", { name: "Excel indir" })).toBeTruthy();
  });

  it("says why the file could not be had", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ status: 422, code: "EXPORT_TOO_LARGE" }), {
        status: 422,
        headers: { "Content-Type": "application/problem+json" },
      }),
    );
    renderWithApp(
      <DownloadButton
        kind="xlsx"
        label="Excel indir"
        path="/api/v1/exports/work-orders.xlsx"
        fallbackName="is-emirleri.xlsx"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excel indir" }));

    expect((await screen.findByRole("alert")).textContent).toContain("10.000 satırdan fazla");
    expect(saved).toBeNull();
  });
});
