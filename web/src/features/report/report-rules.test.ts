import { describe, expect, it } from "vitest";

import { checkAddition, fitWithin } from "./media/rules";
import { parseQrCode } from "./qr/parse";
import { photoRequired } from "./report-types";

describe("checkAddition", () => {
  const photos = (n: number) => Array.from({ length: n }, () => ({ kind: "PHOTO" as const }));

  it("allows five photos and one short video", () => {
    expect(checkAddition(photos(4), { type: "image/jpeg", size: 9e6 })).toBeNull();
    expect(checkAddition(photos(5), { type: "image/png", size: 1 })).toBe("TOO_MANY_PHOTOS");
    expect(checkAddition(photos(5), { type: "video/mp4", size: 1e6 }, 12)).toBeNull();
    expect(checkAddition([{ kind: "VIDEO" }], { type: "video/mp4", size: 1 })).toBe(
      "TOO_MANY_VIDEOS",
    );
    expect(checkAddition([], { type: "video/quicktime", size: 60e6 })).toBe("VIDEO_TOO_BIG");
    expect(checkAddition([], { type: "video/mp4", size: 1 }, 31)).toBe("VIDEO_TOO_LONG");
    expect(checkAddition([], { type: "application/pdf", size: 1 })).toBe("UNSUPPORTED");
  });
});

describe("fitWithin", () => {
  it("shrinks the longer side to 2048 and never enlarges", () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1536, height: 2048 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe("parseQrCode", () => {
  it("reads bare codes and label links", () => {
    expect(parseQrCode("E-7KQ2MZP9HX")).toBe("E-7KQ2MZP9HX");
    expect(parseQrCode(" l-7kq2mzp9hx ")).toBe("L-7KQ2MZP9HX");
    expect(parseQrCode("https://isg.example.com/r/E-7KQ2MZP9HX")).toBe("E-7KQ2MZP9HX");
    expect(parseQrCode("https://isg.example.com/r/E-7KQ2MZP9HX/?src=label")).toBe("E-7KQ2MZP9HX");
  });

  it("rejects other codes", () => {
    expect(parseQrCode("https://example.com")).toBeNull();
    expect(parseQrCode("E-7KQ2MZP9H")).toBeNull();
    expect(parseQrCode("E-7KQ2MZP9HO")).toBeNull(); // O is not used, it looks like 0
    expect(parseQrCode("X-7KQ2MZP9HX")).toBeNull();
  });
});

describe("photoRequired", () => {
  it("follows the API rule", () => {
    expect(photoRequired("UNSAFE_CONDITION")).toBe(true);
    expect(photoRequired("FAULT")).toBe(true);
    expect(photoRequired("NEAR_MISS")).toBe(false);
    expect(photoRequired(undefined)).toBe(false);
  });
});
