import { ApiError } from "@isg/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useCommand } from "./use-command";

function setup(send: (input: string) => Promise<string>, onDone = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useCommand({ send, refresh: [["/api/v1/reports/r1"], ["/api/v1/reports"]], onDone }),
    { wrapper },
  );
  return { result, invalidate, onDone };
}

describe("useCommand", () => {
  it("refreshes the record and its lists after a command", async () => {
    const { result, invalidate, onDone } = setup(async (input) => `done ${input}`);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.run("x");
    });

    expect(outcome).toBe("done x");
    expect(onDone).toHaveBeenCalledWith("done x");
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
  });

  it("reloads the record on a version conflict and says so", async () => {
    const { result, invalidate, onDone } = setup(async () => {
      throw new ApiError(409, { status: 409, code: "VERSION_CONFLICT" });
    });

    let outcome: string | undefined = "not run";
    await act(async () => {
      outcome = await result.current.run("x");
    });

    expect(outcome).toBeUndefined();
    expect(result.current.error).toEqual({ kind: "conflict", key: "conflict" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["/api/v1/reports/r1"] });
    expect(onDone).not.toHaveBeenCalled();
  });

  it("does not reload for a broken rule, and clears the error on the next try", async () => {
    let fail = true;
    const { result, invalidate } = setup(async () => {
      if (fail) throw new ApiError(422, { status: 422, code: "INTERIM_MEASURE_REQUIRED" });
      return "ok";
    });

    await act(async () => {
      await result.current.run("x");
    });
    expect(result.current.error?.key).toBe("rules.INTERIM_MEASURE_REQUIRED");
    expect(invalidate).not.toHaveBeenCalled();

    fail = false;
    await act(async () => {
      await result.current.run("x");
    });
    expect(result.current.error).toBeNull();
  });
});
