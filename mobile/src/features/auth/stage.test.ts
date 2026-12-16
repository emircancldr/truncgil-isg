import { KVKK_NOTICE as WEB_NOTICE } from "../../../../web/src/features/auth/kvkk-notice";
import { KVKK_NOTICE } from "./kvkk-notice";
import { areaOf, mainRole, stageOf } from "./stage";

const EMPLOYEE = ["report.create", "report.read.own"];

describe("first login", () => {
  it("asks for a new password, then for the privacy notice, then opens the tabs", () => {
    expect(stageOf({ passwordChangeRequired: true, kvkkConsentRequired: true })).toBe("password");
    expect(stageOf({ passwordChangeRequired: false, kvkkConsentRequired: true })).toBe("kvkk");
    expect(stageOf({})).toBe("ready");
  });

  it("shows the same privacy notice as the web panel", () => {
    expect(KVKK_NOTICE).toEqual(WEB_NOTICE);
  });
});

describe("areas", () => {
  it.each([
    ["isg", [...EMPLOYEE, "report.review", "workorder.verify"]],
    ["unit", [...EMPLOYEE, "workorder.work"]],
    ["unit", [...EMPLOYEE, "workorder.work", "workorder.assign"]],
    ["employee", EMPLOYEE],
    ["employee", []],
  ])("opens %s for %j", (area, permissions) => {
    expect(areaOf({ permissions })).toBe(area);
  });

  it("names the most telling role", () => {
    expect(mainRole({ roles: ["EMPLOYEE", "OHS_SPECIALIST"] })).toBe("OHS_SPECIALIST");
    expect(mainRole({})).toBe("EMPLOYEE");
  });
});
