import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Instance } from "../types/interfaces/Instance";
import { FetchError } from "../utils/fetchJson";

const settings = vi.hoisted(() => ({
  current: {
    currentInstance: null as Instance | null,
    defaultInstance: null as Instance | null,
  },
}));

vi.mock("./database", () => ({
  database: {
    getSettings: vi.fn(async () => settings.current),
    updateSettings: vi.fn(async (update: Partial<typeof settings.current>) => {
      Object.assign(settings.current, update);
    }),
  },
}));
vi.mock("@mantine/notifications", () => ({
  notifications: { show: vi.fn() },
}));
vi.mock("i18next", () => ({ t: (key: string) => key }));

const { database } = await import("./database");
const { notifications } = await import("@mantine/notifications");
const { setAvailableInstances } = await import("./instances");
const {
  isInstanceFailure,
  NoInstanceError,
  resetInstanceHealth,
  withInstanceFailover,
} = await import("./invidious");

const instance = (domain: string, custom = false) =>
  ({ domain, uri: `https://${domain}`, custom }) as Instance;

const down = () => new FetchError("Bad gateway", { status: 502 });

describe("isInstanceFailure", () => {
  it.each([
    ["a network error", new FetchError("Failed to fetch")],
    ["a 5xx", new FetchError("x", { status: 503 })],
    ["a 403 (blocked)", new FetchError("x", { status: 403 })],
    ["a 429 (rate limited)", new FetchError("x", { status: 429 })],
    ["an HTML page", new FetchError("x", { status: 200, invalidBody: true })],
  ])("is true for %s", (_, error) => {
    expect(isInstanceFailure(error)).toBe(true);
  });

  it.each([
    ["a 404", new FetchError("Video unavailable", { status: 404 })],
    ["a 400", new FetchError("Bad request", { status: 400 })],
    ["a non-fetch error", new Error("boom")],
  ])("is false for %s", (_, error) => {
    expect(isInstanceFailure(error)).toBe(false);
  });
});

describe("withInstanceFailover", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetInstanceHealth();
    settings.current = {
      currentInstance: instance("a.test"),
      defaultInstance: null,
    };
    setAvailableInstances([
      instance("a.test"),
      instance("b.test"),
      instance("c.test"),
      instance("d.test"),
    ]);
  });

  it("uses the current instance when it answers", async () => {
    const request = vi.fn(async (i: Instance) => i.domain);

    await expect(withInstanceFailover(request)).resolves.toBe("a.test");
    expect(request).toHaveBeenCalledTimes(1);
    expect(database.updateSettings).not.toHaveBeenCalled();
  });

  it("throws when there's no current instance yet", async () => {
    settings.current.currentInstance = null;

    await expect(withInstanceFailover(vi.fn())).rejects.toThrow(
      NoInstanceError,
    );
  });

  it("fails over to the next instance and makes it current", async () => {
    const request = vi.fn(async (i: Instance) => {
      if (i.domain === "a.test") throw down();
      return i.domain;
    });

    await expect(withInstanceFailover(request)).resolves.toBe("b.test");
    expect(settings.current.currentInstance?.domain).toBe("b.test");
    expect(notifications.show).toHaveBeenCalledTimes(1);
  });

  it("doesn't fail over on request errors like a 404", async () => {
    const notFound = new FetchError("Video unavailable", { status: 404 });
    const request = vi.fn(async () => {
      throw notFound;
    });

    await expect(withInstanceFailover(request)).rejects.toBe(notFound);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("tries at most 3 instances, then throws the last error", async () => {
    const request = vi.fn<(instance: Instance) => Promise<never>>(async () => {
      throw down();
    });

    await expect(withInstanceFailover(request)).rejects.toThrow("Bad gateway");
    expect(request.mock.calls.map(([i]) => i.domain)).toEqual([
      "a.test",
      "b.test",
      "c.test",
    ]);
    expect(settings.current.currentInstance?.domain).toBe("a.test");
  });

  it("skips instances that just failed", async () => {
    const failing = vi.fn(async (i: Instance) => {
      if (i.domain === "a.test" || i.domain === "b.test") throw down();
      return i.domain;
    });
    await withInstanceFailover(failing); // a, b fail; c becomes current

    settings.current.currentInstance = instance("a.test");
    const request = vi.fn(async (i: Instance) => {
      if (i.domain === "a.test") throw down();
      return i.domain;
    });

    await expect(withInstanceFailover(request)).resolves.toBe("c.test");
    expect(request.mock.calls.map(([i]) => i.domain)).toEqual([
      "a.test",
      "c.test",
    ]);
  });

  it("never leaves a custom instance", async () => {
    settings.current.currentInstance = instance("self.hosted", true);
    const request = vi.fn(async () => {
      throw down();
    });

    await expect(withInstanceFailover(request)).rejects.toThrow("Bad gateway");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("never leaves the default instance", async () => {
    settings.current.defaultInstance = instance("a.test");
    const request = vi.fn(async () => {
      throw down();
    });

    await expect(withInstanceFailover(request)).rejects.toThrow("Bad gateway");
    expect(request).toHaveBeenCalledTimes(1);
  });
});
