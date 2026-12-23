import { tr } from "@/messages/tr";

import { refusalMessage, reportBody, type Draft } from "./submit";

const draft: Draft = {
  type: "FAULT",
  pin: [37.3165, 37.0365],
  note: "  ",
  description: " Pompa su kaçırıyor. ",
};

it("puts what was filled in into the request, without the files", () => {
  expect(reportBody(draft)).toEqual({
    type: "FAULT",
    description: "Pompa su kaçırıyor.",
    source: "IOS",
    position: { type: "Point", coordinates: [37.3165, 37.0365] },
  });
});

it("refuses a body that breaks the contract", () => {
  expect(() => reportBody({ ...draft, description: "a".repeat(2001) })).toThrow();
});

it("explains why the API refused a report", () => {
  expect(refusalMessage("OUTSIDE_SITE")).toBe(tr.report.errors.OUTSIDE_SITE);
  expect(refusalMessage("SOMETHING_NEW")).toBe(tr.errors.generic);
  expect(refusalMessage()).toBe(tr.errors.generic);
});
