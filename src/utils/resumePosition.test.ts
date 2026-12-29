import { describe, expect, it } from "vitest";

import { parseResumePosition } from "./resumePosition";

const stored = (position: number, duration = 600) =>
  JSON.stringify({ videoId: "a", position, duration });

describe("parseResumePosition", () => {
  it("returns the position saved for this video", () => {
    expect(parseResumePosition(stored(120), "a")?.position).toBe(120);
  });

  it("ignores another video's position", () => {
    expect(parseResumePosition(stored(120), "b")).toBeNull();
  });

  it("ignores positions at the very start or end", () => {
    expect(parseResumePosition(stored(2), "a")).toBeNull();
    expect(parseResumePosition(stored(595), "a")).toBeNull();
  });

  it("ignores missing or corrupted data", () => {
    expect(parseResumePosition(null, "a")).toBeNull();
    expect(parseResumePosition("{oops", "a")).toBeNull();
    expect(parseResumePosition('{"videoId":"a"}', "a")).toBeNull();
  });
});
