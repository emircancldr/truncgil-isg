import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { initials } from "@/features/navigation/components/user-menu";

import { Logo } from "./logo";

describe("Logo", () => {
  it("names the product for assistive technology", () => {
    render(<Logo tagline />);
    expect(screen.getByRole("img", { name: "Trunçgil İSG" })).toBeDefined();
  });

  it("draws the four petals and the stem", () => {
    const { container } = render(<Logo markOnly animated={false} />);
    expect(container.querySelectorAll("svg path")).toHaveLength(5);
    expect(container.textContent).toBe("");
  });
});

describe("initials", () => {
  it("takes the first and last name with Turkish capitals", () => {
    expect(initials("ilknur  şahin")).toBe("İŞ");
    expect(initials("Ali Rıza Çelik")).toBe("AÇ");
    expect(initials("  ")).toBe("?");
  });
});
