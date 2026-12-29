import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isReceivingRemotePlay,
  markAsHandled,
  parseRemotePlayEvent,
  sendToRemoteDevice,
} from "./remotePlay";

describe("isReceivingRemotePlay", () => {
  it("stays on in databases older than the setting", () => {
    expect(isReceivingRemotePlay({})).toBe(true);
  });

  it("follows the setting", () => {
    expect(isReceivingRemotePlay({ receiveRemotePlay: false })).toBe(false);
    expect(isReceivingRemotePlay({ receiveRemotePlay: true })).toBe(true);
  });
});

describe("markAsHandled", () => {
  it("accepts a message only once, even after a reload", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
    expect(markAsHandled("first")).toBe(true);
    expect(markAsHandled("first")).toBe(false);

    vi.resetModules();
    const reloaded = await import("./remotePlay");
    expect(reloaded.markAsHandled("first")).toBe(false);
    expect(reloaded.markAsHandled("second")).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe("parseRemotePlayEvent", () => {
  const event = (message: string) => JSON.stringify({ id: "x", message });

  it("reads the video id", () => {
    expect(parseRemotePlayEvent(event('{"videoId":"dQw4w9WgXcQ"}'))).toEqual({
      id: "x",
      videoId: "dQw4w9WgXcQ",
    });
  });

  it("ignores anything else", () => {
    expect(parseRemotePlayEvent(event('{"videoId":"../../evil"}'))).toBeNull();
    expect(parseRemotePlayEvent(event("hello"))).toBeNull();
    expect(parseRemotePlayEvent("null")).toBeNull();
  });
});

describe("sendToRemoteDevice", () => {
  const payload = { deviceUuid: "device", videoId: "dQw4w9WgXcQ" };
  afterEach(() => vi.unstubAllGlobals());

  it("stops at the first relay that accepts", async () => {
    const fetch = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetch);
    await sendToRemoteDevice(payload);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("falls back on the next relay, then fails", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(new Response("{}"));
    vi.stubGlobal("fetch", fetch);
    await sendToRemoteDevice(payload);
    expect(fetch).toHaveBeenCalledTimes(2);

    fetch.mockResolvedValue(new Response("", { status: 403 }));
    await expect(sendToRemoteDevice(payload)).rejects.toThrow();
  });
});
