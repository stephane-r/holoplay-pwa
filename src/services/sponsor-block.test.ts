import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ categories: ["sponsor"] }));

vi.mock("./database", () => ({
  database: {
    getSettings: vi.fn(async () => ({
      sponsorBlockCategories: mocks.categories,
    })),
  },
}));

const { getSponsorBlockSegments } = await import("./sponsor-block");

const respond = (body: unknown, status = 200) =>
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response(typeof body === "string" ? body : JSON.stringify(body), {
      status,
    }),
  );

beforeEach(() => {
  mocks.categories = ["sponsor"];
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => vi.unstubAllGlobals());

describe("getSponsorBlockSegments", () => {
  it("only sends the start of the id's hash, and picks the right video", async () => {
    const segment = { category: "sponsor", videoDuration: 60 };
    respond([
      {
        videoID: "other",
        segments: [{ ...segment, UUID: "x", segment: [0, 1] }],
      },
      {
        videoID: "dQw4w9WgXcQ",
        segments: [{ ...segment, UUID: "y", segment: [5, 9.5] }],
      },
    ]);

    expect(await getSponsorBlockSegments("dQw4w9WgXcQ")).toEqual({
      segments: [{ ...segment, UUID: "y", startTime: 5, endTime: 9.5 }],
    });
    const url = String(vi.mocked(fetch).mock.calls[0][0]);
    expect(url).toMatch(/\/skipSegments\/[0-9a-f]{4}\?/);
    expect(url).not.toContain("dQw4w9WgXcQ");
  });

  it("treats 404 as no segments, but reports other failures", async () => {
    respond("Not Found", 404);
    expect(await getSponsorBlockSegments("a")).toEqual({ segments: [] });

    respond("Oops", 500);
    await expect(getSponsorBlockSegments("a")).rejects.toThrow();
  });

  it("asks nothing without a category to skip", async () => {
    mocks.categories = [];
    expect(await getSponsorBlockSegments("a")).toEqual({ segments: [] });
    expect(fetch).not.toHaveBeenCalled();
  });
});
