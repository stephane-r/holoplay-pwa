import { describe, expect, it } from "vitest";

import {
  type HistoryVideo,
  formatHistoryMonth,
  groupHistory,
  uniqueVideos,
} from "./history";

const NOW = new Date(2026, 11, 29, 10);

const play = (videoId: string, date?: Date): HistoryVideo => ({
  type: "video",
  videoId,
  title: videoId,
  thumbnail: "",
  liveNow: false,
  lengthSeconds: 60,
  createdAt: date?.toISOString(),
});

describe("groupHistory", () => {
  it("groups by calendar day, then week, then month", () => {
    const groups = groupHistory(
      [
        play("a", new Date(2026, 11, 29, 0, 5)),
        play("b", new Date(2026, 11, 28, 23, 55)),
        play("c", new Date(2026, 11, 23, 12)),
        play("d", new Date(2026, 11, 22, 12)),
        play("e", new Date(2026, 10, 30, 12)),
        play("f"),
      ],
      NOW,
    );

    expect(groups.map(({ id, videos }) => [id, videos[0].videoId])).toEqual([
      ["today", "a"],
      ["yesterday", "b"],
      ["week", "c"],
      ["2026-12", "d"],
      ["2026-11", "e"],
      ["older", "f"],
    ]);
  });

  it("keeps every play, latest first", () => {
    const [group] = groupHistory(
      [play("a", NOW), play("b", NOW), play("a", NOW)],
      NOW,
    );

    expect(group.videos.map(({ videoId }) => videoId)).toEqual(["a", "b", "a"]);
  });
});

it("names the month groups", () => {
  expect(formatHistoryMonth("2026-11", "en")).toBe("November 2026");
  expect(formatHistoryMonth("today", "en")).toBeNull();
});

it("keeps the first of each video", () => {
  const videos = ["a", "b", "a"].map((videoId) => ({ videoId }));
  expect(uniqueVideos(videos)).toEqual([{ videoId: "a" }, { videoId: "b" }]);
});
