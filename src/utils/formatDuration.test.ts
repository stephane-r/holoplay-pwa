import { expect, it } from "vitest";

import { formatDuration } from "./formatDuration";

const format = (seconds: number) =>
  formatDuration(seconds, "en").replace(/\s/g, " ");

it("formats a duration in hours and minutes", () => {
  expect(format(20)).toBe("1 min");
  expect(format(16 * 60 - 5)).toBe("16 min");
  expect(format(3600)).toBe("1 hr");
  expect(format(3900)).toBe("1 hr 5 min");
});
