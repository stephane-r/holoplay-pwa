import { describe, expect, it } from "vitest";

import type { Instance } from "../types/interfaces/Instance";
import {
  type InvidiousInstanceEntry,
  filterAndParseInstances,
  pickCurrentInstance,
} from "./instances";

const entry = (
  domain: string,
  overrides: Partial<Omit<Instance, "domain">> = {},
): InvidiousInstanceEntry => [
  domain,
  {
    api: true,
    cors: true,
    type: "https",
    uri: `https://${domain}`,
    monitor: { uptime: 99, down: false },
    ...overrides,
  } as Omit<Instance, "domain">,
];

const instance = (domain: string, custom = false) =>
  ({ domain, uri: `https://${domain}`, custom }) as Instance;

describe("filterAndParseInstances", () => {
  it("keeps only https instances with API and CORS enabled", () => {
    const result = filterAndParseInstances([
      entry("ok.test"),
      entry("no-api.test", { api: false }),
      entry("no-cors.test", { cors: false }),
      entry("tor.onion", { type: "onion" }),
    ]);

    expect(result.map(({ domain }) => domain)).toEqual(["ok.test"]);
  });

  it("ignores unchecked instances while a checked one is left", () => {
    const result = filterAndParseInstances([
      entry("unchecked.test", { api: null, cors: null }),
      entry("checked.test"),
    ]);

    expect(result.map(({ domain }) => domain)).toEqual(["checked.test"]);
  });

  it("falls back to unchecked instances seen up when none is checked", () => {
    const result = filterAndParseInstances([
      entry("unchecked.test", { api: null, cors: null }),
      entry("unmonitored.ygg", { api: null, cors: null, monitor: null }),
      entry("no-api.test", { api: false, cors: false }),
      entry("unchecked-down.test", {
        api: null,
        cors: null,
        monitor: { down: true },
      }),
      entry("unchecked.onion", { api: null, cors: null, type: "onion" }),
    ]);

    expect(result.map(({ domain }) => domain)).toEqual(["unchecked.test"]);
  });

  it("drops instances the monitor reports as down", () => {
    const result = filterAndParseInstances([
      entry("up.test"),
      entry("down.test", { monitor: { uptime: 99, down: true } }),
    ]);

    expect(result.map(({ domain }) => domain)).toEqual(["up.test"]);
  });

  it("keeps unmonitored instances, ranked last", () => {
    const result = filterAndParseInstances([
      entry("unmonitored.test", { monitor: null }),
      entry("monitored.test"),
    ]);

    expect(result.map(({ domain }) => domain)).toEqual([
      "monitored.test",
      "unmonitored.test",
    ]);
  });

  it("ranks instances by uptime, best first", () => {
    const result = filterAndParseInstances([
      entry("low.test", { monitor: { uptime: 90 } }),
      entry("high.test", { monitor: { uptime: 99.9 } }),
      entry("mid.test", { monitor: { uptime: 95 } }),
    ]);

    expect(result.map(({ domain }) => domain)).toEqual([
      "high.test",
      "mid.test",
      "low.test",
    ]);
  });

  it("flattens [domain, data] tuples into instances", () => {
    const [result] = filterAndParseInstances([entry("ok.test")]);

    expect(result).toMatchObject({ domain: "ok.test", uri: "https://ok.test" });
  });
});

describe("pickCurrentInstance", () => {
  const listed = [instance("a.test"), instance("b.test"), instance("c.test")];

  it("prefers the default instance when still listed", () => {
    expect(
      pickCurrentInstance(
        {
          defaultInstance: instance("b.test"),
          currentInstance: instance("c.test"),
        },
        listed,
      )?.domain,
    ).toBe("b.test");
  });

  it("keeps a custom default instance even if unlisted", () => {
    const custom = instance("self.hosted", true);

    expect(
      pickCurrentInstance(
        { defaultInstance: custom, currentInstance: null },
        listed,
      ),
    ).toBe(custom);
  });

  it("keeps the current instance across boots when still listed", () => {
    expect(
      pickCurrentInstance(
        { defaultInstance: null, currentInstance: instance("c.test") },
        listed,
      )?.domain,
    ).toBe("c.test");
  });

  it("keeps a custom current instance", () => {
    const custom = instance("self.hosted", true);

    expect(
      pickCurrentInstance(
        { defaultInstance: null, currentInstance: custom },
        listed,
      ),
    ).toBe(custom);
  });

  it("falls back to the current instance when a default is no longer listed", () => {
    expect(
      pickCurrentInstance(
        {
          defaultInstance: instance("gone.test"),
          currentInstance: instance("a.test"),
        },
        listed,
      )?.domain,
    ).toBe("a.test");
  });

  it("picks a random listed instance when the current one is gone", () => {
    expect(
      pickCurrentInstance(
        { defaultInstance: null, currentInstance: instance("gone.test") },
        listed,
        () => 0.5,
      )?.domain,
    ).toBe("b.test");
  });

  it("keeps the current instance when the list is empty", () => {
    const current = instance("gone.test");

    expect(
      pickCurrentInstance(
        { defaultInstance: null, currentInstance: current },
        [],
      ),
    ).toBe(current);
  });

  it("returns null with no list and no current instance", () => {
    expect(
      pickCurrentInstance({ defaultInstance: null, currentInstance: null }, []),
    ).toBeNull();
  });
});
