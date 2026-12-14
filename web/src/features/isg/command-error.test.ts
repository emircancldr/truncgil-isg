import { ApiError } from "@isg/api-client";
import { describe, expect, it } from "vitest";

import { describeError, ifMatch } from "./command-error";

const api = (status: number, code?: string, errors?: Record<string, string>) =>
  new ApiError(status, { status, code, errors });

describe("describeError", () => {
  it("treats a stale version, a changed state and a missing ETag as conflicts", () => {
    expect(describeError(api(409, "VERSION_CONFLICT"))).toEqual({
      kind: "conflict",
      key: "conflict",
    });
    expect(describeError(api(409, "INVALID_TRANSITION"))).toEqual({
      kind: "conflict",
      key: "transition",
    });
    expect(describeError(api(409, "REPORT_ALREADY_LINKED")).key).toBe("alreadyLinked");
    expect(describeError(api(428)).kind).toBe("conflict");
  });

  it("names the business rule when the screen can explain it", () => {
    expect(describeError(api(422, "INTERIM_MEASURE_REQUIRED"))).toEqual({
      kind: "rule",
      key: "rules.INTERIM_MEASURE_REQUIRED",
    });
    expect(describeError(api(422, "SOMETHING_NEW"))).toEqual({ kind: "rule", key: "rule" });
  });

  it("does not call a value someone else already uses a stale record", () => {
    expect(describeError(api(409, "EMPLOYEE_NO_ALREADY_USED"))).toEqual({
      kind: "rule",
      key: "rules.EMPLOYEE_NO_ALREADY_USED",
    });
  });

  it("keeps the field errors of a rejected form", () => {
    expect(describeError(api(400, "VALIDATION_FAILED", { title: "must not be blank" }))).toEqual({
      kind: "validation",
      key: "validation",
      fields: { title: "must not be blank" },
    });
  });

  it("tells a lost connection apart from a server error", () => {
    expect(describeError(new TypeError("Failed to fetch")).kind).toBe("network");
    expect(describeError(api(500)).kind).toBe("unknown");
    expect(describeError(api(403)).key).toBe("forbidden");
  });
});

describe("ifMatch", () => {
  it("quotes the version as the API's ETag", () => {
    expect(ifMatch(3)).toEqual({ "If-Match": '"3"' });
    expect(() => ifMatch(undefined)).toThrow();
  });
});
