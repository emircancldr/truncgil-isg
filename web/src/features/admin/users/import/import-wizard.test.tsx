import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { ImportWizard } from "./import-wizard";

const api = vi.hoisted(() => ({ previewEmployeeImport: vi.fn(), importEmployees: vi.fn() }));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
}));

const csv = new File(["Sicil No;Ad Soyad"], "personel.csv", { type: "text/csv" });
const choose = (file: File) =>
  fireEvent.change(screen.getByLabelText(/Dosya seçin/), { target: { files: [file] } });
const PREVIEW = {
  totalRows: 3,
  newRows: 1,
  existingRows: 1,
  errorRows: 1,
  rows: [
    {
      row: 2,
      employeeNo: "20001",
      fullName: "Gül Çelik",
      unitName: "Elektrik",
      memberRole: "MANAGER",
      existing: false,
    },
    { row: 3, employeeNo: "1001", fullName: "Ayşe Yılmaz", existing: true },
  ],
  errors: [{ row: 4, employeeNo: "20002", message: "Ad soyad boş." }],
};
const preview = (over: object = {}) =>
  api.previewEmployeeImport.mockResolvedValue({ data: { ...PREVIEW, ...over } });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ImportWizard", () => {
  it("offers the template through the app's own proxy", () => {
    renderWithApp(<ImportWizard />);
    expect(screen.getByRole("link", { name: "Şablonu indir" }).getAttribute("href")).toBe(
      "/api/bff/admin/users/import/template.xlsx",
    );
  });

  it("refuses other file types and large files without sending them", () => {
    renderWithApp(<ImportWizard />);
    choose(new File(["x"], "liste.pdf"));
    expect(screen.getByRole("alert").textContent).toMatch(/dosya türü/);
    const large = new File(["x"], "liste.xlsx");
    Object.defineProperty(large, "size", { value: 6 * 1024 * 1024 });
    choose(large);
    expect(screen.getByRole("alert").textContent).toMatch(/5 MB/);
    expect(api.previewEmployeeImport).not.toHaveBeenCalled();
  });

  it("shows what would change, then imports with the initial password", async () => {
    preview();
    api.importEmployees.mockResolvedValue({
      data: { jobId: "j1", createdRows: 1, updatedRows: 1, errorRows: 1, errors: PREVIEW.errors },
    });
    renderWithApp(<ImportWizard />);
    choose(csv);

    const table = within(await screen.findByRole("table"));
    expect(table.getByText("Elektrik (Sorumlu)")).toBeDefined();
    expect(table.getByText("Güncellenecek")).toBeDefined();
    expect(screen.getByText("Ad soyad boş.")).toBeDefined();
    expect(screen.getByText(/1 kişi zaten kayıtlı/)).toBeDefined();

    const submit = screen.getByRole("button", { name: "2 kişiyi aktar" });
    fireEvent.change(screen.getByLabelText("Başlangıç şifresi"), { target: { value: "kisa" } });
    fireEvent.click(submit);
    expect(screen.getByText("Başlangıç şifresi en az 10 karakter olmalı.")).toBeDefined();
    expect(api.importEmployees).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Başlangıç şifresi"), {
      target: { value: "Ilk-Sifre-2026" },
    });
    fireEvent.click(submit);
    expect((await screen.findByRole("status")).textContent).toBe("2 kişi aktarıldı.");
    expect(api.importEmployees).toHaveBeenCalledWith({
      file: csv,
      initialPassword: "Ilk-Sifre-2026",
    });
    expect(screen.getByRole("link", { name: "Hata raporunu indir" }).getAttribute("href")).toBe(
      "/api/bff/admin/users/import/j1/errors.csv",
    );
  });

  it("asks for no password when the file only updates known people", async () => {
    preview({ newRows: 0, errorRows: 0, errors: [] });
    api.importEmployees.mockResolvedValue({ data: { createdRows: 0, updatedRows: 1 } });
    renderWithApp(<ImportWizard />);
    choose(csv);

    fireEvent.click(await screen.findByRole("button", { name: "1 kişiyi aktar" }));
    expect(screen.queryByLabelText("Başlangıç şifresi")).toBeNull();
    await waitFor(() =>
      expect(api.importEmployees).toHaveBeenCalledWith({ file: csv, initialPassword: undefined }),
    );
    expect(await screen.findByRole("status")).toBeDefined();
    expect(screen.queryByRole("link", { name: "Hata raporunu indir" })).toBeNull();
  });

  it("explains an unusable file and cannot import one with errors only", async () => {
    api.previewEmployeeImport.mockRejectedValueOnce(new ApiError(422, { code: "MISSING_COLUMNS" }));
    renderWithApp(<ImportWizard />);
    choose(csv);
    expect((await screen.findByRole("alert")).textContent).toMatch(/Sicil No ya da Ad Soyad/);

    preview({ newRows: 0, existingRows: 0, rows: [] });
    choose(csv);
    expect(await screen.findByText(/aktarılabilecek kişi yok/)).toBeDefined();
    expect(screen.queryByRole("button", { name: /kişiyi aktar/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Başka dosya seç" }));
    expect(screen.getByLabelText(/Dosya seçin/)).toBeDefined();
  });
});
