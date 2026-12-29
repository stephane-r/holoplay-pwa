import { describe, expect, it } from "vitest";

import { getBrowserRegion } from "./browserRegion";

describe("getBrowserRegion", () => {
  it("reads or guesses the country", () => {
    expect(getBrowserRegion(["fr-CA", "en-US"])).toBe("CA");
    expect(getBrowserRegion(["fr"])).toBe("FR");
    expect(getBrowserRegion(["ja"])).toBe("JP");
  });

  it("tries the next language when one gives no country", () => {
    expect(getBrowserRegion(["es-419", "es"])).toBe("ES");
    expect(getBrowserRegion(["", "de-AT"])).toBe("AT");
  });

  it("always gives a country", () => {
    expect(getBrowserRegion(["es-419"])).toBe("US");
    expect(getBrowserRegion([])).toBe("US");
  });
});
