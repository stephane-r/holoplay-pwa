import { describe, expect, it } from "vitest";

import type { Channel } from "../types/interfaces/Channel";
import { formatedCardChannel } from "./formatData";
import { getFavoriteKey } from "./libraryPayload";

describe("formatedCardChannel", () => {
  it("makes a card that can be a favorite from a channel's own page", () => {
    // Unlike search results, this API response has no `type`.
    const card = formatedCardChannel({
      author: "Channel",
      authorId: "UC123",
    } as Channel);
    expect(card.type).toBe("channel");
    expect(getFavoriteKey(card)).toBe("UC123");
  });
});
