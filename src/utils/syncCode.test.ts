import { describe, expect, it } from "vitest";

import {
  formatSyncCode,
  generateSyncCode,
  normalizeSyncCode,
} from "./syncCode";

describe("sync codes", () => {
  it("survive being displayed and typed back", () => {
    const code = generateSyncCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{12}$/);
    expect(normalizeSyncCode(formatSyncCode(code))).toBe(code);
  });

  it("are grouped, even while being typed", () => {
    expect(formatSyncCode("k7qf2m9xrt4b")).toBe("K7QF-2M9X-RT4B");
    expect(formatSyncCode("k7qf")).toBe("K7QF");
    expect(formatSyncCode("k7qf2")).toBe("K7QF-2");
    expect(formatSyncCode("")).toBe("");
  });

  it("forgive look-alikes, spaces and extra characters", () => {
    expect(normalizeSyncCode(" oil0 k7qf 2m9x zzz")).toBe("0110K7QF2M9X");
  });
});
