import { expect, it } from "vitest";

import { shuffle } from "./shuffle";

it("returns every item once, without changing the original", () => {
  const items = [1, 2, 3, 4, 5];
  const result = shuffle(items);

  expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
  expect(items).toEqual([1, 2, 3, 4, 5]);
  expect(shuffle([])).toEqual([]);
});
