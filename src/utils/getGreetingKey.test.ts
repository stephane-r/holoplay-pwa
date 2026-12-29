import { expect, it } from "vitest";

import { getGreetingKey } from "./getGreetingKey";

it("follows the time of day", () => {
  expect(getGreetingKey(3)).toBe("greeting.evening");
  expect(getGreetingKey(5)).toBe("greeting.morning");
  expect(getGreetingKey(12)).toBe("greeting.afternoon");
  expect(getGreetingKey(18)).toBe("greeting.evening");
});
