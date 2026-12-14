import { readdirSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { ALL_ITEMS, itemFor, mayVisit, menuFor } from "./menu";

const EMPLOYEE = ["report.create", "report.read.own"];
const UNIT_MANAGER = [
  ...EMPLOYEE,
  "workorder.read.unit",
  "workorder.work",
  "workorder.assign",
  "analytics.read.unit",
];
const OHS = [
  ...EMPLOYEE,
  "report.review",
  "workorder.verify",
  "workorder.read.all",
  "analytics.read.all",
];
const ADMIN = [
  ...EMPLOYEE,
  "admin.users",
  "admin.roles",
  "admin.organization",
  "admin.settings",
  "audit.read",
];

const labels = (perms: string[]) => menuFor(perms).flatMap((s) => s.items.map((i) => i.label));

describe("menuFor", () => {
  it("gives an employee only the general screens", () => {
    expect(menuFor(EMPLOYEE).map((s) => s.id)).toEqual(["general"]);
  });

  it("follows the screen inventory of the plan for each role", () => {
    expect(labels(UNIT_MANAGER)).toEqual(
      expect.arrayContaining(["unitWork", "myTasks", "dashboard", "map"]),
    );
    expect(labels(UNIT_MANAGER)).not.toContain("review");
    expect(labels(OHS)).toEqual(expect.arrayContaining(["review", "verify", "dashboard"]));
    expect(labels(OHS)).not.toContain("users");
    expect(labels(ADMIN)).toEqual(
      expect.arrayContaining(["users", "roles", "organization", "qrLabels", "settings", "audit"]),
    );
  });

  it("lists every screen once", () => {
    const hrefs = ALL_ITEMS.map((i) => i.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});

describe("route check", () => {
  it("matches nested paths to the longest entry", () => {
    expect(itemFor("/yonetim/kullanicilar/42")?.label).toBe("users");
    expect(itemFor("/")?.label).toBe("home");
    expect(itemFor("/bilinmeyen")).toBeUndefined();
  });

  it("refuses screens outside the permissions and leaves other pages alone", () => {
    expect(mayVisit("/yonetim/ayarlar", EMPLOYEE)).toBe(false);
    expect(mayVisit("/yonetim/ayarlar", ADMIN)).toBe(true);
    expect(mayVisit("/isg/degerlendirme", UNIT_MANAGER)).toBe(false);
    expect(mayVisit("/sifre-degistir", EMPLOYEE)).toBe(true);
  });
});

describe("screens", () => {
  it("has a page behind every menu entry", () => {
    const app = resolve("src/app/(app)");
    const pages = readdirSync(app, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith("page.tsx"))
      .map((file) => `/${file.replace(/\([^/]+\)\//g, "").replace(/\/?page\.tsx$/, "")}`);
    expect(ALL_ITEMS.map((item) => item.href).filter((href) => !pages.includes(href))).toEqual([]);
  });
});
