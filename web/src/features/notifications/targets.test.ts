import { describe, expect, it } from "vitest";

import { notificationHref } from "./targets";

const OHS = ["report.review", "workorder.verify", "workorder.read.all"];
const UNIT = ["workorder.work", "workorder.read.own"];
const EMPLOYEE = ["report.create"];

describe("notificationHref", () => {
  it("sends a specialist to review and verification", () => {
    expect(notificationHref({ type: "REPORT_SUBMITTED", reportId: "r1" }, OHS)).toBe(
      "/isg/degerlendirme/r1",
    );
    expect(notificationHref({ type: "WORK_ORDER_RESOLVED", workOrderId: "w1" }, OHS)).toBe(
      "/isg/dogrulama/w1",
    );
  });

  it("sends the unit to the task", () => {
    expect(notificationHref({ type: "WORK_ORDER_ASSIGNED", workOrderId: "w1" }, UNIT)).toBe(
      "/gorevlerim/w1",
    );
    expect(
      notificationHref({ type: "COMMENT_ADDED", workOrderId: "w1", reportId: "r1" }, UNIT),
    ).toBe("/gorevlerim/w1");
  });

  it("sends the reporter to their own report", () => {
    expect(
      notificationHref({ type: "REPORT_CLOSED", reportId: "r1", workOrderId: "w1" }, EMPLOYEE),
    ).toBe("/bildirimlerim/r1");
    expect(notificationHref({ type: "COMMENT_ADDED", reportId: "r1" }, EMPLOYEE)).toBe(
      "/bildirimlerim/r1",
    );
  });

  it("has no screen for work the user cannot open", () => {
    expect(
      notificationHref({ type: "WORK_ORDER_CREATED", workOrderId: "w1" }, EMPLOYEE),
    ).toBeNull();
  });
});
