import { describe, expect, it } from "vitest";

import { followOrder, moveItem } from "./reorder";

const videos = (ids: string) => [...ids].map((videoId) => ({ videoId }));
const ids = (list: { videoId: string }[] | null) =>
  list?.map(({ videoId }) => videoId).join("") ?? null;

describe("moveItem", () => {
  it("moves an item down and up", () => {
    expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
  });
});

describe("followOrder", () => {
  it("takes the playlist's new order", () => {
    expect(ids(followOrder(videos("abc"), videos("abc"), videos("cab")))).toBe(
      "cab",
    );
  });

  it("keeps the videos the playlist doesn't have in place", () => {
    expect(ids(followOrder(videos("axbc"), videos("abc"), videos("cba")))).toBe(
      "cxba",
    );
  });

  it("ignores videos missing from the queue", () => {
    expect(ids(followOrder(videos("ac"), videos("abc"), videos("cba")))).toBe(
      "ca",
    );
  });

  it("leaves a shuffled queue alone", () => {
    expect(followOrder(videos("bca"), videos("abc"), videos("cba"))).toBeNull();
  });
});
