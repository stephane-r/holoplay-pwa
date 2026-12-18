import { describe, expect, it } from "vitest";

import {
  DEFAULT_SEARCH,
  buildSearchUrl,
  buildTrendingUrl,
  parseSearchParams,
  parseTrendingParams,
} from "./routeParams";

describe("parseSearchParams", () => {
  it("returns the defaults for an empty query string", () => {
    expect(parseSearchParams("")).toEqual(DEFAULT_SEARCH);
  });

  it("reads every filter", () => {
    expect(
      parseSearchParams(
        "?q=lofi&type=playlist&sortBy=view_count&time=week&duration=long&service=youtube_music",
      ),
    ).toEqual({
      q: "lofi",
      type: "playlist",
      sortBy: "view_count",
      time: "week",
      duration: "long",
      service: "youtube_music",
    });
  });

  it("falls back to defaults for unknown values", () => {
    expect(
      parseSearchParams("?q=a&type=nope&sortBy=x&time=1&duration=&service=y"),
    ).toEqual({ ...DEFAULT_SEARCH, q: "a" });
  });

  it("decodes and trims the query", () => {
    expect(parseSearchParams("?q=%20daft%20punk%20").q).toBe("daft punk");
  });

  it("round-trips through buildSearchUrl", () => {
    const search = { ...DEFAULT_SEARCH, q: "a & b", type: "all" as const };
    const url = buildSearchUrl(search);
    expect(parseSearchParams(url.slice(url.indexOf("?")))).toEqual(search);
  });
});

describe("buildSearchUrl", () => {
  it("points to the bare search page without a query", () => {
    expect(buildSearchUrl(DEFAULT_SEARCH)).toBe("/search");
  });
});

describe("parseTrendingParams", () => {
  it("defaults to music with no region", () => {
    expect(parseTrendingParams("")).toEqual({ type: "music", region: null });
  });

  it("reads the type and uppercases the region", () => {
    expect(parseTrendingParams("?type=gaming&region=fr")).toEqual({
      type: "gaming",
      region: "FR",
    });
  });

  it("ignores an invalid type or region", () => {
    expect(parseTrendingParams("?type=x&region=france")).toEqual({
      type: "music",
      region: null,
    });
  });
});

describe("buildTrendingUrl", () => {
  it("omits a missing region", () => {
    expect(buildTrendingUrl({ type: "news", region: null })).toBe(
      "/trending?type=news",
    );
  });

  it("includes a chosen region", () => {
    expect(buildTrendingUrl({ type: "news", region: "JP" })).toBe(
      "/trending?type=news&region=JP",
    );
  });
});
