import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { Settings } from "./settings";

const api = vi.hoisted(() => ({
  useListSettings: vi.fn(),
  useListAdminSlaPolicies: vi.fn(),
  useGetCompany: vi.fn(),
  updateSetting: vi.fn(),
  changeCompanyLogo: vi.fn(),
  removeCompanyLogo: vi.fn(),
}));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
}));

const settings = [
  { key: "company.name", kind: "TEXT", value: "", options: [], version: 0 },
  { key: "notification.push.enabled", kind: "BOOLEAN", value: true, options: [], version: 2 },
  { key: "notification.email.enabled", kind: "BOOLEAN", value: false, options: [], version: 1 },
  { key: "ai.mode", kind: "CHOICE", value: "OFF", options: ["OFF"], version: 0 },
];
const loaded = (data: unknown) => ({
  data: { data },
  isPending: false,
  isError: false,
  isSuccess: true,
});
const file = (name: string, type: string, size = 10) => {
  const made = new File(["x"], name, { type });
  Object.defineProperty(made, "size", { value: size });
  return made;
};
const choose = (chosen: File) =>
  fireEvent.change(screen.getByLabelText("Logo"), { target: { files: [chosen] } });

beforeEach(() => {
  api.useListSettings.mockReturnValue(loaded(settings));
  api.useListAdminSlaPolicies.mockReturnValue(loaded([]));
  api.useGetCompany.mockReturnValue(loaded({}));
  api.updateSetting.mockResolvedValue({ data: {} });
  api.changeCompanyLogo.mockResolvedValue({ data: {} });
  api.removeCompanyLogo.mockResolvedValue({ data: undefined });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Settings", () => {
  it("saves the trimmed company name with the version it was read at", async () => {
    renderWithApp(<Settings />);
    fireEvent.change(screen.getByLabelText("Firma adı"), { target: { value: " Örnek Çelik " } });
    fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));
    await waitFor(() =>
      expect(api.updateSetting).toHaveBeenCalledWith(
        "company.name",
        { value: "Örnek Çelik" },
        { headers: { "If-Match": '"0"' } },
      ),
    );
  });

  it("switches a channel at once and explains when that fails", async () => {
    api.updateSetting.mockRejectedValue(new ApiError(403, { status: 403 } as never));
    renderWithApp(<Settings />);
    const email = screen.getByRole("switch", { name: "E-posta bildirimleri" });
    expect(email.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(email);
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(api.updateSetting).toHaveBeenCalledWith(
      "notification.email.enabled",
      { value: true },
      { headers: { "If-Match": '"1"' } },
    );
    expect(email.getAttribute("aria-checked")).toBe("false");
  });

  it("offers no choice while the server only knows AI as off", () => {
    renderWithApp(<Settings />);
    const mode = screen.getByLabelText<HTMLSelectElement>("Çalışma modu");
    expect(mode.disabled).toBe(true);
    expect(mode.selectedOptions[0]?.textContent).toBe("Kapalı");
  });

  it("uploads a logo and refuses files the server would not take", async () => {
    renderWithApp(<Settings />);
    expect(screen.getByText("Henüz logo yüklenmedi.")).toBeDefined();
    choose(file("logo.svg", "image/svg+xml"));
    expect(screen.getByRole("alert").textContent).toContain("PNG ya da JPEG");
    choose(file("logo.png", "image/png", 6 * 1024 * 1024));
    expect(screen.getByRole("alert").textContent).toContain("5 MB");
    expect(api.changeCompanyLogo).not.toHaveBeenCalled();

    const logo = file("logo.png", "image/png");
    choose(logo);
    await waitFor(() => expect(api.changeCompanyLogo).toHaveBeenCalledWith({ file: logo }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the stored logo and removes it", async () => {
    api.useGetCompany.mockReturnValue(loaded({ name: "Örnek Çelik", logoVersion: "17" }));
    renderWithApp(<Settings />);
    const logo = screen.getByRole("img", { name: "Örnek Çelik logosu" });
    expect(logo.getAttribute("src")).toMatch(/\/company\/logo\.png\?v=17$/);
    fireEvent.click(screen.getByRole("button", { name: "Logoyu kaldır" }));
    await waitFor(() => expect(api.removeCompanyLogo).toHaveBeenCalled());
  });
});
