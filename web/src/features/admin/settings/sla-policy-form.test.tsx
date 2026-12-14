import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { SlaPolicyForm } from "./sla-policy-form";

const api = vi.hoisted(() => ({ updateSlaPolicy: vi.fn() }));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
}));

const policy = {
  id: "p2",
  priority: "P2" as const,
  responseMinutes: 240,
  resolutionMinutes: 2880,
  version: 1,
};
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const change = (name: string, value: string) =>
  fireEvent.change(field(name), { target: { value } });
const button = () => screen.getByRole<HTMLButtonElement>("button");

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("SlaPolicyForm", () => {
  it("sends minutes, then shows that the new times are saved", async () => {
    api.updateSlaPolicy.mockResolvedValue({ data: {} });
    const { rerender } = renderWithApp(<SlaPolicyForm policy={policy} />);
    expect(field("P2 Müdahale süresi").value).toBe("4");
    expect(button().disabled).toBe(true);

    change("P2 Çözüm süresi", "3");
    fireEvent.click(button());
    await waitFor(() =>
      expect(api.updateSlaPolicy).toHaveBeenCalledWith(
        "p2",
        { responseMinutes: 240, resolutionMinutes: 4320 },
        { headers: { "If-Match": '"1"' } },
      ),
    );
    rerender(<SlaPolicyForm policy={{ ...policy, resolutionMinutes: 4320, version: 2 }} />);
    expect(await screen.findByText("Kaydedildi")).toBeTruthy();
  });

  it("does not send a resolution time shorter than the response time", () => {
    renderWithApp(<SlaPolicyForm policy={policy} />);
    change("P2 Çözüm süresi birimi", "minutes");
    expect(screen.getByText("Çözüm süresi müdahale süresinden kısa olamaz.")).toBeTruthy();
    expect(button().disabled).toBe(true);
  });
});
