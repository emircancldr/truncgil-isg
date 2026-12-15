import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { ErrorView } from "./error-view";

afterEach(cleanup);

describe("ErrorView", () => {
  it("apologises in plain words, shows the server's code and tries again", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    const error = Object.assign(new Error("hidden"), { digest: "4127301" });
    renderWithApp(<ErrorView error={error} retry={retry} />);

    expect(screen.getByRole("heading", { name: "Bir şeyler ters gitti" })).toBeDefined();
    expect(screen.getByText("Hata kodu: 4127301")).toBeDefined();
    expect(screen.queryByText("hidden")).toBeNull();
    expect(screen.getByRole("link", { name: /Ana sayfaya dön/ }).getAttribute("href")).toBe("/");

    fireEvent.click(screen.getByRole("button", { name: "Tekrar dene" }));
    expect(retry).toHaveBeenCalled();
  });
});
