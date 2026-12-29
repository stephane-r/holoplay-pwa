import { describe, expect, it } from "vitest";

import { includesText } from "./includesText";

describe("includesText", () => {
  it("ignores case, accents and surrounding spaces", () => {
    expect(includesText("Beyoncé - Halo", " beyonce ")).toBe(true);
    expect(includesText("Ete indien", "Été")).toBe(true);
    expect(includesText("Halo", "hello")).toBe(false);
  });

  it("matches anything when empty", () => {
    expect(includesText("Halo", "")).toBe(true);
  });
});
