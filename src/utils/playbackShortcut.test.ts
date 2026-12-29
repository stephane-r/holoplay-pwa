import { describe, expect, it } from "vitest";

import { getPlaybackShortcut } from "./playbackShortcut";

const press = (key: string, options = {}) =>
  getPlaybackShortcut({
    key,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    repeat: false,
    ...options,
  });

describe("getPlaybackShortcut", () => {
  it("maps the playback keys", () => {
    expect(press(" ")).toBe("toggle");
    expect(press("ArrowLeft")).toBe("backward");
    expect(press("ArrowRight")).toBe("forward");
    expect(press("ArrowLeft", { shiftKey: true })).toBe("previous");
    expect(press("ArrowRight", { shiftKey: true })).toBe("next");
    expect(press("m")).toBe("mute");
    expect(press("a")).toBeNull();
  });

  it("finds the help key whatever the keyboard layout", () => {
    expect(press("?")).toBe("help");
    expect(press("?", { shiftKey: true })).toBe("help");
  });

  it("leaves the browser's own shortcuts alone", () => {
    expect(press("ArrowLeft", { altKey: true })).toBeNull();
    expect(press("ArrowLeft", { metaKey: true })).toBeNull();
    expect(press("m", { ctrlKey: true })).toBeNull();
    expect(press(" ", { shiftKey: true })).toBeNull();
  });
});
